/**
 * 本地开发机防 Fake-IP (198.18.0.0/15) 污染辅助模块（供 Wrangler CLI 通过 NODE_OPTIONS=--import 加载）：
 * 当本机代理软件退出但系统 DNS 仍对 *.cloudflare.com / *.workers.dev 返回 198.18.x.x 虚拟地址时，
 * 自动通过 Cloudflare 官方 DoH (1.1.1.1) 解析真实 A 记录，保持完整 TLS 证书与 SNI 校验不变。
 */
import dns from "node:dns";
import https from "node:https";

const TARGET_HOST_RE =
  /(?:^|\.)(?:cloudflare\.com|workers\.dev|cloudflarestorage\.com)$/i;
const FAKE_IPV4_RE = /^198\.1[89]\.\d+\.\d+$/;

const cache = new Map();
const originalLookup = dns.lookup.bind(dns);

function resolveViaCloudflareDoH(hostname) {
  const cached = cache.get(hostname);
  if (cached && cached.expiresAt > Date.now()) {
    return Promise.resolve(cached.addresses);
  }
  return new Promise((resolve, reject) => {
    const req = https.get(
      `https://1.1.1.1/dns-query?name=${encodeURIComponent(hostname)}&type=A`,
      {
        headers: { Accept: "application/dns-json" },
        timeout: 5000,
      },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`DoH HTTP ${res.statusCode}`));
          return;
        }
        let raw = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          raw += chunk;
        });
        res.on("end", () => {
          try {
            const parsed = JSON.parse(raw);
            const ips = (parsed.Answer || [])
              .filter((ans) => ans.type === 1 && /^\d+\.\d+\.\d+\.\d+$/.test(ans.data))
              .map((ans) => ans.data);
            if (ips.length === 0) {
              reject(new Error(`No A records for ${hostname}`));
              return;
            }
            cache.set(hostname, {
              addresses: ips,
              expiresAt: Date.now() + 60_000,
            });
            resolve(ips);
          } catch (err) {
            reject(err);
          }
        });
      },
    );
    req.on("timeout", () => {
      req.destroy(new Error("DoH timeout"));
    });
    req.on("error", reject);
  });
}

dns.lookup = function patchedLookup(hostname, options, callback) {
  let opts = options;
  let cb = callback;
  if (typeof options === "function") {
    cb = options;
    opts = {};
  }
  const normalizedOpts =
    typeof opts === "number" ? { family: opts } : opts || {};

  if (!hostname || !TARGET_HOST_RE.test(hostname)) {
    return originalLookup(hostname, opts, cb);
  }

  return originalLookup(hostname, opts, (err, address, family) => {
    const isFake =
      !err &&
      (typeof address === "string"
        ? FAKE_IPV4_RE.test(address)
        : Array.isArray(address) &&
          address.some((item) => FAKE_IPV4_RE.test(item.address)));

    if (!err && !isFake) {
      cb(null, address, family);
      return;
    }

    resolveViaCloudflareDoH(hostname)
      .then((ips) => {
        if (normalizedOpts.all) {
          cb(
            null,
            ips.map((ip) => ({ address: ip, family: 4 })),
          );
        } else {
          cb(null, ips[0], 4);
        }
      })
      .catch(() => {
        cb(err, address, family);
      });
  });
};
