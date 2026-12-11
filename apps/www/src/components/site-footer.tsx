import cloudflare from "#/assets/cloudflare.png";
import heart from "#/assets/heart.png";

const gitHash = import.meta.env.VITE_GIT_HASH;
const repo = "https://github.com/BlankParticle/BlankParticle";

export function SiteFooter() {
  return (
    <footer className="signoff flex flex-col items-center gap-2">
      <a href={gitHash === "development" ? repo : `${repo}/commit/${gitHash}`} title="View source on GitHub">
        Made with <img src={heart} className="pixel" alt="love" width={18} height={16} /> by Rahul
      </a>
      <a href="https://workers.cloudflare.com" className="text-sm font-medium">
        <img src={cloudflare} className="pixel" alt="" width={32} height={15} />
        Powered by Cloudflare Workers
      </a>
    </footer>
  );
}
