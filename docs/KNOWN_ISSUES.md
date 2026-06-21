# Known Issues

## Swagger UI Execute Can Hang In Browser

Status: open.

Observed behavior:

- Backend endpoint works through `curl` and should work through Postman.
- Example verified endpoint: `GET http://localhost:3001/api/v1/towers?page=1&limit=10`.
- Backend logs show the request can complete with HTTP `200`.
- Swagger UI may still show `LOADING` after clicking Execute.

Notes:

- The root cause is not confirmed yet.
- Current suspicion is Swagger UI/browser-side behavior, cache, or extension interference rather than API/query latency.
- For now, use curl or Postman for API testing.
- Revisit Swagger UI configuration later if interactive docs remain important.
