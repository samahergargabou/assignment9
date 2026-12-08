# Assignment 11 browser preflight evidence

I opened the React app at `http://localhost:5173`, signed in, opened Chrome DevTools Network, and typed `pride` into the title filter. Network showed both the preflight and the fetch for the book search.

I selected the preflight row and read these fields from its Headers panel:

| Field | Observed value |
| --- | --- |
| Request URL | `http://localhost:3000/api/books?q=pride&order=asc&page=1&limit=5` |
| Request method | `OPTIONS` |
| Status | `204 No Content` |
| Response `Access-Control-Allow-Headers` | `authorization` |
| Response `Access-Control-Allow-Methods` | `GET,HEAD,PUT,PATCH,POST,DELETE` |

The server allowed the browser to send the Authorization header on the book search. The corresponding fetch showed `200` in the Network list.
