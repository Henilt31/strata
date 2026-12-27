# Backend from first principles
> Build one small service and carry it from a socket to production. Every unit improves the same project.

## The wire #networking
### HTTP by hand
- Send a raw HTTP request over a TCP socket and read the reply ~45m !light ^http [HTTP overview](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview)
- Write a tiny HTTP server with no framework ~90m !deep after:http ^server
- Handle keep-alive, a slow client and an oversized body ~75m !deep after:server
### A real API
- Design resources and status codes for a bookmarks service on paper ~40m !light ^design
- Build create, read, update and delete with input validation ~90m after:design ^crud
- Add cursor pagination and explain why offsets drift ~60m after:crud

## State #databases
### Relational thinking
- Model bookmarks, tags and users, then justify each key ~50m ^schema
- Write ten queries, including one window function ~70m after:schema [window functions](https://www.postgresql.org/docs/current/tutorial-window.html)
- Read three query plans and fix the slowest with an index ~75m !deep after:schema ^plans [Use The Index, Luke](https://use-the-index-luke.com/)
### Transactions
- Reproduce a lost update with two terminals ~60m !deep after:schema ^lost
- Fix it with a row lock, then with a version column ~60m after:lost
- Write a migration that is safe while old code is running ~60m

## Trust #security
### Identity
- Store passwords properly and explain each parameter ~45m [OWASP guide](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- Add sessions with secure cookies, expiry and logout ~75m ^sessions
- Attack your own API for broken access control ~60m !deep after:sessions

## Scale and failure #reliability
### Doing less work
- Add a cache and write down every way it can be stale ~70m ^cache
- Move email sending to a queue with retries ~80m !deep ^queue
- Make the job safe to run twice ~60m after:queue
### Knowing what broke
- Add structured logs with a request id ~45m !light
- Measure p50 and p99 under load and find the knee ~75m !deep
- Set timeouts everywhere, then kill the database and watch ~60m

## Shipping #operations
### From laptop to server
- Write a small, non-root container image ~60m ^image [Dockerfile practices](https://docs.docker.com/build/building/best-practices/)
- Run tests and build on every push ~60m after:image ^ci
- Deploy with health checks and roll back once on purpose ~80m !deep after:ci
- Back up the database and prove you can restore it ~60m !deep
- Write the one-page runbook you would want at 3am ~45m !light
