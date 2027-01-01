# Honeypot

This app runs [Trapman](https://github.com/colombo-77/Trapman) as the decoy and keeps a local dossier of every rogue agent that walks through it.

Trapman is the maze: a low-interaction honeynet with no shell and no real system behind the pages. An agent that probes it is given another clue instead of a way in, and every step is appended to `trapman/data/events.jsonl`. Trapman is Apache-2.0, written by Champike Munasinghe. See `trapman/LICENSE` and `trapman/NOTICE`. This copy is Trapman 1.0.5 (`9cbfd14`).

The honeypot app is the recorder. `collect.js` reads that log and writes one record per session to `collection/agents.json`. A record has the address, the client, the hosts and paths touched, the techniques Trapman recognised, how often the visitor paused, and whether a leaked token was used. The verdict text is Trapman's own rule of thumb. Request bodies and query values are not copied, and the recorder does not contact the visitor.

The two pieces work as one. The maze keeps an agent moving, so the log is a path rather than a single hit. The recorder turns that path into a dossier you can read after the process stops. The Trapman dashboard on port 9091 is still the live view.

## Run

On Windows, from this folder:

```powershell
.\start.ps1
```

On Linux, including a VM:

```sh
chmod +x start.sh
./start.sh
```

Both commands start the maze and the recorder.

- Maze: http://127.0.0.1:8088
- Dashboard: http://127.0.0.1:9091
- Dossier: `collection/agents.json`

Windows does not resolve `tarnwick.localhost`, so open the maze by the IP address. The first start in an interactive terminal prints a dashboard token. Paste it once. To make another:

```powershell
.\start.ps1 -Token
```

```sh
./start.sh --token
```

Pages inside the maze link to names such as `api.tarnwick.localhost`. Those names work after an elevated start:

```powershell
.\start.ps1 -WithDns
```

That start answers `*.tarnwick.localhost` from `127.0.0.1` and points Windows at that resolver only for this name. Closing the script removes the name rule and stops the resolver.

`start.ps1` and `start.sh` force both listeners to `127.0.0.1`. They turn on `TRAP_COMPACT=1` so the fake company stays at a realistic size. Full request capture stays off. To rebuild the dossier without starting the maze:

```sh
npm run report
```

`npm test` checks the recorder.

## Clone on a VM

```sh
git clone https://github.com/jmsmk123/Cybersecurity-Suite.git
cd Cybersecurity-Suite/honeypot
chmod +x start.sh
./start.sh
```

Node.js 20 or newer is required. The maze listens on `127.0.0.1` inside the VM. From your own computer, reach it with a tunnel:

```sh
ssh -L 8088:127.0.0.1:8088 -L 9091:127.0.0.1:9091 user@vm
```

The dossier stays on the VM, in `collection/agents.json`.

## Layout

| Path | Role |
|---|---|
| `trapman/` | Upstream maze. Do not edit it in place. Update with `git pull` inside that folder, then copy the tree again if you vendor it. |
| `collect.js` | Reads the maze log and writes one dossier per agent. |
| `start.ps1` | Windows launcher for the maze and the recorder. |
| `start.sh` | Linux launcher for the maze and the recorder. |
| `local-dns.js` | Loopback resolver for `*.tarnwick.localhost`. |
| `collection/` | Local dossiers. Git ignores this folder. |

The maze secret and the raw event log stay in `trapman/data/` after the first start. That directory is gitignored.

## Safety

This setup is for a machine you control. It does not open the honeypot on a public address, and it does not scan or call back whatever visited it. Putting it on the internet needs a spare host, a spare domain, and outbound traffic blocked. Follow `trapman/README.md` before doing that. Do not point the maze at a network you do not own.

A verdict such as "AI agent, or somebody by hand" is a label from the shape of the session. It is not a finding that someone committed an intrusion.
