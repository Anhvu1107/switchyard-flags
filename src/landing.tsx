import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  GitFork as Brand,
  Terminal,
  Braces,
  History,
  Users,
} from "lucide-react";
import "@fontsource-variable/space-grotesk";
import "./landing.css";
import { evaluate, initial } from "./domain";

const params = new URLSearchParams(location.search);
const vi = params.has("lang")
  ? params.get("lang") === "vi"
  : document.referrer.split("?")[0].endsWith("/vi.html") ||
    navigator.language.startsWith("vi");
const t = (en: string, vn: string) => (vi ? vn : en);
document.documentElement.lang = t("en", "vi");
const source = "https://github.com/Anhvu1107/switchyard-flags";
const guide = source + "#run-locally";
const publicPage = import.meta.env.MODE === "overview";
const enter = publicPage ? guide : "./app.html";
const flip = () => {
  const url = new URL(location.href);
  url.searchParams.set("lang", vi ? "en" : "vi");
  location.assign(url);
};
const product = "Switchyard";
const openText = t("Open console", "Mở bảng điều khiển");
function Action() {
  return (
    <a className="action" data-open href={enter}>
      {publicPage ? t("Run locally", "Hướng dẫn chạy") : openText}
      <ArrowRight size={19} />
    </a>
  );
}
const mark = (
  <a href="#start" className="wordmark">
    <Brand size={28} strokeWidth={2.25} />
    {product}
  </a>
);
function Header() {
  return (
    <header id="start">
      <nav className="wrap" aria-label={t("Main", "Điều hướng")}>
        {mark}
        <div className="links">
          <a href="#features">{t("Toolkit", "Công cụ")}</a>
          <button
            className="lang"
            onClick={flip}
            aria-label={t("Tiếng Việt", "English")}
          >
            {t("VI", "EN")}
          </button>
          <a className="sign" href={publicPage ? source : enter}>
            {publicPage ? t("Source", "Mã nguồn") : t("Sign in", "Đăng nhập")}
            <ArrowUpRight size={16} />
          </a>
        </div>
      </nav>
    </header>
  );
}
function Foot() {
  return (
    <footer className="wrap">
      {mark}
      <span>
        {t("Interactive preview · Sample data", "Xem thử · Dữ liệu mẫu")}
      </span>
      <a href={source}>
        GitHub <ArrowUpRight size={15} />
      </a>
    </footer>
  );
}
function Landing() {
  const [percent, set] = useState(initial.flags[0].percent);
  const flag = { ...initial.flags[0], percent };
  const users = Array.from(
    { length: 200 },
    (_, i) => evaluate(flag, "guest-" + i).enabled,
  );
  return (
    <>
      <Header />
      <main>
        <div className="wrap">
          <div className="banner">
            <span>
              <Terminal size={17} /> {t("Feature flags", "Cờ tính năng")}
            </span>
            <code>/&nbsp; {flag.key}</code>
          </div>
          <div className="intro">
            <h1>
              {t("Roll out in", "Phát hành theo")}{" "}
              <span>{t("stages.", "từng đợt.")}</span>
            </h1>
            <div>
              <p>
                {t(
                  "Choose who gets a new feature. Adjust the rollout below to see which of 200 sample users get access.",
                  "Chọn nhóm người dùng được dùng tính năng mới. Kéo thanh bên dưới để xem ai trong 200 người dùng mẫu được cấp quyền.",
                )}
              </p>
              <Action />
            </div>
          </div>
          <section className="console">
            <div className="control">
              <label htmlFor="range">
                {t("Rollout target", "Tỷ lệ mục tiêu")}
              </label>
              <output htmlFor="range" data-result>
                {percent}%
              </output>
              <input
                id="range"
                type="range"
                min={0}
                max={100}
                value={percent}
                onChange={(e) => set(+e.target.value)}
              />
              <div className="presets">
                {[10, 25, 50, 100].map((k) => (
                  <button
                    key={k}
                    data-try
                    aria-pressed={k === percent}
                    onClick={() => set(k)}
                  >
                    {k}%
                  </button>
                ))}
              </div>
            </div>
            <figure>
              <figcaption>
                <span>{t("Sample cohort", "Nhóm mẫu")}</span>
                <strong aria-live="polite">
                  {users.filter(Boolean).length} / 200 {t("enabled", "đã bật")}
                </strong>
              </figcaption>
              <div className="dots" aria-hidden="true">
                {users.map((on, i) => (
                  <i className={on ? "on" : ""} key={i} />
                ))}
              </div>
            </figure>
          </section>
          <section id="features">
            <article>
              <Users />
              <h2>{t("Stable cohorts", "Nhóm ổn định")}</h2>
              <p>
                {t(
                  "Raise the target and everyone with access keeps it. Check who enters or leaves before publishing.",
                  "Khi tăng tỷ lệ, người đã được cấp quyền vẫn giữ quyền truy cập. Xem ai được thêm vào hoặc rời nhóm trước khi áp dụng.",
                )}
              </p>
            </article>
            <article>
              <Braces />
              <h2>{t("Evaluation API", "API kiểm tra")}</h2>
              <p>
                {t(
                  "Check a specific flag and user ID to see the decision and assigned bucket.",
                  "Tra cứu bằng khóa tính năng và mã người dùng để xem nhóm và kết quả bật hoặc tắt.",
                )}
              </p>
            </article>
            <article>
              <History />
              <h2>{t("Change history", "Lịch sử thay đổi")}</h2>
              <p>
                {t(
                  "Review the previous settings for the last 12 published changes.",
                  "Xem lại cấu hình trước mỗi lần cập nhật trong 12 thay đổi gần nhất.",
                )}
              </p>
            </article>
          </section>
        </div>
      </main>
      <Foot />
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Landing />);
