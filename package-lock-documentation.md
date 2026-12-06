# package-lock
Pin the shared design-system dependency for reproducible website builds.

`package-lock.json` records the package source and transitive dependencies used by npm ci. The public website copies CSS assets from that installed package during its build.
