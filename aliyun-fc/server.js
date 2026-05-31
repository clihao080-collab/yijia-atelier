"use strict";

const http = require("http");
const { handler } = require("./index");

const port = Number(process.env.PORT || 9000);

const server = http.createServer(async (request, response) => {
  const chunks = [];

  request.on("data", (chunk) => chunks.push(chunk));
  request.on("end", async () => {
    const body = Buffer.concat(chunks).toString("utf8");
    const result = await handler({
      httpMethod: request.method,
      headers: request.headers,
      body,
      isBase64Encoded: false,
    });

    response.writeHead(result.statusCode, result.headers);
    response.end(result.body);
  });
});

server.listen(port, "0.0.0.0", () => {
  console.log(`YIJIA enquiry service listening on port ${port}`);
});
