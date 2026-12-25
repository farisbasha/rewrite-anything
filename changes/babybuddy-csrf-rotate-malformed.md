---
type: fix
---
django-to-fastapi (Baby Buddy example): the port replaces a `csrftoken` cookie of the wrong format on every request, whatever the method or the user, and sets the fresh cookie with `Vary: Cookie`, as Django's `CsrfViewMiddleware.process_request` does (#1212). Before, it did this only inside the CSRF check for a logged-in unsafe request.
