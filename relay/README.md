# Optional Atlas torrent relay

The production frontend can play WebTorrent without this container. This separate service reads pieces from standard peers and serves HTTP ranges for approved files. It does not transcode. Browsers must support the selected container, video and audio codecs.

Use a host that allows BitTorrent and permits outgoing TCP and UDP. Run one process per container behind a TLS endpoint with response buffering disabled. The relay accepts only explicitly listed torrent hashes and file indices. Never enable an unrestricted proxy. The origin check is for browser isolation and cannot authenticate non-browser requests. Apply upstream request limits, bandwidth caps and disk quotas before exposing it. Allow only files approved for public redistribution.

1. Build the image from the relay directory. Provide writable ephemeral storage under /tmp. Limit disk use at the host. Three active swarms can use up to 36 GiB in total. Inactive swarms are dropped after roughly a minute.
2. Set ATLAS_ORIGIN to the exact HTTPS site origin without a trailing slash. Set ATLAS_FILES to a comma-separated list of lowercase 40-character v1 info hashes with a slash and zero-based file index appended to each. Do not include spaces or magnet URLs. PORT defaults to 8080.
3. Set VITE_ATLAS_RELAY to the relay HTTPS origin in the frontend build, and VITE_ATLAS_FILES to the same public list. Redeploy the frontend. An approved release shows an Atlas server badge. Selecting Play in browser starts the relay. Direct WebRTC remains a separate explicit choice.
4. To roll back, unset the two frontend variables, redeploy and stop the relay.

Keep the container isolated from internal networks and metadata endpoints. There is no published relay address in the repository. The service is disabled when the frontend configuration is absent.
