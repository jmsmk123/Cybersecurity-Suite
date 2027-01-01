// Loopback DNS for the Trapman maze. Answers only tarnwick.localhost names.
// Bind fails on port 53 unless this process is allowed to listen there.
import dgram from 'node:dgram';

const domain = (process.env.TRAP_DOMAIN || 'tarnwick.localhost').toLowerCase().replace(/\.$/, '');
const bindHost = process.env.DNS_BIND || '127.0.0.1';
const bindPort = Number(process.env.DNS_PORT || 53);

function readName(buf, offset) {
  const labels = [];
  let cursor = offset;
  let end = offset;
  let jumps = 0;
  let jumped = false;
  while (cursor < buf.length && jumps < 16) {
    const len = buf[cursor];
    if (len === 0) {
      if (!jumped) end = cursor + 1;
      return { name: labels.join('.'), end };
    }
    if ((len & 0xc0) === 0xc0) {
      if (cursor + 1 >= buf.length) return null;
      if (!jumped) end = cursor + 2;
      cursor = ((len & 0x3f) << 8) | buf[cursor + 1];
      jumped = true;
      jumps += 1;
      continue;
    }
    if (cursor + 1 + len > buf.length) return null;
    labels.push(buf.subarray(cursor + 1, cursor + 1 + len).toString('ascii'));
    cursor += 1 + len;
    if (!jumped) end = cursor;
  }
  return null;
}

function inZone(name) {
  const host = name.toLowerCase().replace(/\.$/, '');
  return host === domain || host.endsWith(`.${domain}`);
}

function answer(msg) {
  if (msg.length < 12) return null;
  const question = readName(msg, 12);
  if (!question) return null;
  const typeAt = question.end;
  if (typeAt + 4 > msg.length) return null;
  const qtype = msg.readUInt16BE(typeAt);
  const qclass = msg.readUInt16BE(typeAt + 2);
  const name = question.name;
  const rd = msg.readUInt16BE(2) & 0x0100;
  const id = msg.subarray(0, 2);
  const questionBytes = msg.subarray(12, typeAt + 4);

  let rcode = 5;
  let rdata = null;
  if (qclass === 1 && inZone(name)) {
    if (qtype === 1) rdata = Buffer.from([127, 0, 0, 1]);
    else if (qtype === 28) rdata = Buffer.from([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
    rcode = rdata ? 0 : 0;
  }
  const flags = 0x8400 | rd | rcode;
  const ancount = rdata ? 1 : 0;
  const header = Buffer.alloc(12);
  id.copy(header, 0);
  header.writeUInt16BE(flags, 2);
  header.writeUInt16BE(1, 4);
  header.writeUInt16BE(ancount, 6);
  const parts = [header, questionBytes];
  if (rdata) {
    const rr = Buffer.alloc(12 + rdata.length);
    rr.writeUInt16BE(0xc00c, 0);
    rr.writeUInt16BE(qtype, 2);
    rr.writeUInt16BE(1, 4);
    rr.writeUInt32BE(30, 6);
    rr.writeUInt16BE(rdata.length, 10);
    rdata.copy(rr, 12);
    parts.push(rr);
  }
  return Buffer.concat(parts);
}

const socket = dgram.createSocket('udp4');
socket.on('message', (msg, rinfo) => {
  const out = answer(msg);
  if (out) socket.send(out, rinfo.port, rinfo.address);
});
socket.on('error', (err) => {
  console.error(`local dns failed: ${err.message}`);
  process.exit(1);
});
socket.bind(bindPort, bindHost, () => {
  console.log(`local dns  ${bindHost}:${bindPort}  *.${domain} -> 127.0.0.1`);
});
