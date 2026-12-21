---
when: phase=scaffold|prove, mode=api, area=global|build
level: should
check: review
evidence: examples/api-spring-to-fastapi/rig/Dockerfile.new
---
# Build and run

| id | Rule | Why |
|---|---|---|
| build.01 | Pin every Python dependency in `requirements.txt` and install it in its own image layer, before `COPY app` | The seeded-defect runner rebuilds the port once per defect; the layer is reused. |
| build.02 | Run `uvicorn app.main:app` with `--no-access-log --no-server-header` | The judge does not compare `server` or `date`; access lines would only fill the side log the rig saves. |
| build.03 | Keep the SQLite file in the mounted data dir (`DB_PATH=/data/dev.db`, `WORKDIR /data`) and create the schema with `create table if not exists` at start | The rig reads `dev.db` from the data dir of each side. |
| build.04 | One uvicorn worker, sync `def` handlers | FastAPI runs sync handlers in its thread pool; SQLite with one writer at a time keeps the order the judge sees. |

Calibrated: Python 3.12, uvicorn 0.58.0.
