# Mappings and their evidence

Every mapping in this pack points at evidence: a proof run, the sample port, or an upstream source file.

| Mapping | What it covers | Evidence |
|---|---|---|
| [routing.md](routing.md) | Spring's filter chain and MVC as one raw ASGI layer in front of FastAPI: order of checks, trailing slash, 404, 405, OPTIONS, HEAD, error page, no docs pages | [port spring.py](../../../examples/api-spring-to-fastapi/port/app/spring.py), [PORT-LOG](../proof/PORT-LOG.md) entries 1 and 3, [DEFECTS](../proof/DEFECTS.md) |
| [headers.md](headers.md) | Spring Security's six headers, CorsFilter as an ASGI class of the port, Tomcat's page, JSON without a charset | [port spring.py](../../../examples/api-spring-to-fastapi/port/app/spring.py), [Starlette 1.10.0 middleware/cors.py](https://github.com/Kludex/starlette/blob/1.10.0/starlette/middleware/cors.py), [PORT-LOG](../proof/PORT-LOG.md) entry 1 |
| [auth.md](auth.md) | the token filter and the URL rules in the layer, no HTTPBearer, PyJWT and bcrypt | [port auth.py](../../../examples/api-spring-to-fastapi/port/app/auth.py), [FastAPI 0.168.2 security/http.py](https://github.com/fastapi/fastapi/blob/0.168.2/fastapi/security/http.py), [DEFECTS](../proof/DEFECTS.md) |
| [json.md](json.md) | Jackson's reading rules in Python, no Pydantic request models, 400 and 415, getters, validation messages | [port jackson.py](../../../examples/api-spring-to-fastapi/port/app/jackson.py), [PORT-LOG](../proof/PORT-LOG.md) entry 3 |
| [java.md](java.md) | Java's HashSet order, trim, int conversion, `\s`, `@Email` and paging in Python | [port java.py](../../../examples/api-spring-to-fastapi/port/app/java.py), [port tests](../../../examples/api-spring-to-fastapi/port/tests/test_java.py), [PORT-LOG](../proof/PORT-LOG.md) entry 2 |
| [data.md](data.md) | the original's DDL, MyBatis SQL with SQLAlchemy Core, empty `in` lists, `<set>`, `<where>`, the feed's `limit`, timestamps, transactions | [port store.py](../../../examples/api-spring-to-fastapi/port/app/store.py), [PORT-LOG](../proof/PORT-LOG.md) entry 1 |
| [build.md](build.md) | pinned requirements, the image, uvicorn flags, the data dir | [Dockerfile](../../../examples/api-spring-to-fastapi/rig/Dockerfile.new), [PORT-LOG](../proof/PORT-LOG.md) entry 3 |
| [original.md](original.md) | what the original does before and around its controllers that a port must keep, and FastAPI's different default (written before the port) | [the original at its pin](https://github.com/gothinkster/spring-boot-realworld-example-app/tree/ee17e31aafe733d98c4853c8b9a74d7f2f6c924a), [PREREG.md](../proof/PREREG.md) |
