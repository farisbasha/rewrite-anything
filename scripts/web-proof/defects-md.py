#!/usr/bin/env python3
"""Writes <pack>/proof/DEFECTS.md of a web pack from the results.tsv of web-mutants.yml and a small JSON of descriptions.
usage: defects-md.py <results.tsv> <desc.json> <out.md> [<scores.json>]
desc.json: {title, intro_extra, run, how, rows: {id: {defect, where, miss?: reason}}}
A row is caught when any of the three checks (structure, default pixel, strict pixel) fails on a loaded page; a miss needs a reason.
A row whose build failed ("build-failed") or that the harness could not judge (a check printed "error": a capture missing, the
original's page not loading) is an error: never caught, never missed, and left out of the judged count. A row whose port page did not
render although both sides were captured and the original loaded (a check printed "blank") is caught when the clean control rendered
those states (it passes every check): the defect broke the page a visitor sees. It is an error next to any "error" cell.
A control that is not clean (#841) needs <scores.json> from score-defects.mjs: a row is then caught only through failing results the
control does not have, and a row that fails only where the control fails is "already failing in control" (not evidence, not caught,
still judged). With a clean control the scores are not read and the table is the same as before."""
import json, sys

tsv, desc, out = sys.argv[1:4]
scores = json.load(open(sys.argv[4]))["rows"] if len(sys.argv) > 4 else None
d = json.load(open(desc))
res = {}
for line in open(tsv):
    p = line.rstrip("\n").split("\t")
    if len(p) >= 4:
        res[p[0]] = p[1:]
ctl = res["control-unmodified"]
clean = ctl[:3] == ["pass", "pass", "pass"]
assert clean or ("error" not in ctl[:3] and "blank" not in ctl[:3]), f"the control was not judged: {ctl}"
assert clean or scores is not None, f"the control is not clean: {ctl}; score the rows against it with score-defects.mjs and pass its scores.json"
rows, caught = [], 0
errors = masked = 0
for rid, r in d["rows"].items():
    s, p, q = (res[rid] + ["", "", ""])[:3]
    if not clean and s != "build-failed" and "error" not in (s, p, q):
        sc = scores.get(rid)
        assert sc, f"{rid}: no score in scores.json"
        if sc["result"] == "error":
            errors += 1
            rows.append(f"| {rid} | {r['defect']} | {r['where']} | {s} | {p} | {q} | error | {sc.get('why', 'not judged')} |")
            continue
        if sc["result"] == "caught":
            caught += 1
            rows.append(f"| {rid} | {r['defect']} | {r['where']} | {s} | {p} | {q} | caught | ({sc['beyondCount']} failing result(s) beyond the control) |")
        elif sc["result"] == "already-failing-in-control":
            masked += 1
            rows.append(f"| {rid} | {r['defect']} | {r['where']} | {s} | {p} | {q} | already failing in control | not evidence: it fails only where the control fails ({sc['shared']}) |")
        else:
            assert r.get("miss"), f"{rid}: a miss needs a reason"
            rows.append(f"| {rid} | {r['defect']} | {r['where']} | {s} | {p} | {q} | missed | {r['miss']} |")
        continue
    if "blank" in (s, p, q) and "error" not in (s, p, q) and s != "build-failed":
        # the control rendered every state (asserted above), so the defect made the page blank: caught
        caught += 1
        rows.append(f"| {rid} | {r['defect']} | {r['where']} | {s} | {p} | {q} | caught | (the page did not render) |")
        continue
    if s == "build-failed" or "error" in (s, p, q):
        errors += 1
        why = "the build failed" if s == "build-failed" else "the page did not load (a state was not captured), so nothing was judged"
        rows.append(f"| {rid} | {r['defect']} | {r['where']} | {s} | {p} | {q} | error | {why} |")
        continue
    hit = "fail" in (s, p, q)
    caught += hit
    if not hit:
        assert r.get("miss"), f"{rid}: a miss needs a reason"
    rows.append(f"| {rid} | {r['defect']} | {r['where']} | {s} | {p} | {q} | {'caught' if hit else 'missed'} | {'' if hit else r['miss']} |")
judged = len(d["rows"]) - errors
control_text = (
    "A control row comes first: the port unchanged, built and judged\nthe same way, passes all three checks, so a \"caught\" is the defect and not the build."
    if clean
    else "A control row comes first: the port unchanged, built and judged\nthe same way. It is NOT clean, so a row counts as caught only through failing (check, state) results the control does not have;\na row that fails only where the control fails is \"already failing in control\": not evidence, not caught, still judged."
)
text = f"""# Planted defects: {d['title']}

{len(d['rows'])} defects, each planted alone in a fresh copy of the port, built like the port, captured with the proof's own `rwa web capture`
and judged against the original captured twice: **structure** (the element tree), **pixel** with the default thresholds (`--tolerant`), and
**strict pixel** (budget = the noise floor of the original). "Caught" = at least one check fails a state. The list was committed before the
first run and no defect, threshold or tolerance was changed after a result. {control_text}

| Id | Defect | Where | Structure | Pixel | Strict pixel | Result | Why missed |
|---|---|---|---|---|---|---|---|
| control-unmodified | the port as it is | (none) | {ctl[0]} | {ctl[1]} | {ctl[2]} | {'clean' if clean else 'not clean'} | |
{chr(10).join(rows)}

**{caught} of {judged} judged defects caught.**{f' {masked} of the others already failing in control (not evidence, not caught).' if masked else ''}{f' {errors} not judged (error: the build failed or the page did not load).' if errors else ''}

{d.get('notes','')}
How it ran: {d['how']}
"""
open(out, "w").write(text)
print(f"{caught}/{judged} caught, {masked} already failing in control, {errors} errors")
