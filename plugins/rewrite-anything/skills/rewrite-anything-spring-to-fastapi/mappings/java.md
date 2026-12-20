---
when: phase=port|fix, mode=api, area=handlers|validation
level: must
check: G16
evidence: examples/api-spring-to-fastapi/port/app/java.py
---
# The Java behind the original's answers, in Python

Python's built-ins differ from Java's in ways the corpus sees. Each row is checked by `port/tests/test_java.py`, whose
tables are the Go port's `java_test.go`.

| id | Java in the original | Python port | Why |
|---|---|---|---|
| java.01 | `new HashSet<>(tagList)`: tags stored and answered in HashMap bucket order of `String.hashCode()` | `hash_set_order`: the hash over UTF-16 units with int32 overflow, `(h ^ (h >>> 16)) & (n - 1)`, n from `max(size / .75 + 1, 16)` | `set()` order is salted per process (`PYTHONHASHSEED`); `dict.fromkeys` keeps request order (defect `tags-in-request-order`). |
| java.02 | `@NotBlank` uses `String.trim()`, which drops chars up to U+0020 only | `java_trim` | `str.strip()` also drops U+00A0, so a no-break space username is "can't be empty" (`edge/19`, defect `python-strip-for-trim`). |
| java.03 | `@RequestParam int`: all whitespace removed, `0x`, `0X`, `#` after an optional `-` as hex, else `Integer.valueOf`, int32 range, else 400 | `parse_spring_int` | `int("0x1")` raises and `int("1_0")` is 10 (`edge/09`, `edge/10`, `edge/12`, defect `python-int-for-param`). |
| java.04 | `Article.toSlug`: lower case, then `[\&|[\uFE30-\uFFA0]|’|”|\s?,.]+` becomes `-`, where Java's `\s` is `[ \t\n\x0B\f\r]` | the class written out with ASCII whitespace | Python's `\s` also matches U+00A0 and U+3000 (defect `unicode-whitespace-slug`, which this corpus cannot see). |
| java.05 | Hibernate Validator's `@Email`: null and `""` valid, `a@b` valid, lengths in UTF-16 units | `is_email` | `edge/20`, `edge/21`. |
| java.06 | `new Page(offset, limit)`: offset below 1 is 0, limit below 1 is 20, above 100 is 100 | `page_of` | probes `pagination-*`, `flow/46`, `flow/47`. |

Calibrated: Python 3.12 against OpenJDK 11.
