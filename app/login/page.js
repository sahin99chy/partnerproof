import AuthPanel from "@/app/components/AuthPanel.js";
import Logo from "@/app/components/Logo.js";
import { privateMetadata } from "@/lib/seo.js";
export const metadata = privateMetadata("Sign in", "/login");
export const dynamic = "force-dynamic";
export default async function Login({ searchParams }) {
  const sp = await searchParams;
  return (<section className="auth-wrap">
    <div className="auth-intro"><Logo compact markSize={40} />
      <p className="eyebrow">Operator desk</p>
      <h1>Your sponsor desk, saved.</h1>
      <p className="lede">Sign in to keep placements, proof, money and pipeline in your own Amplify Postgres workspace. Sponsor proof pages and the media kit stay public by link.</p></div>
    <AuthPanel next={typeof sp?.next === "string" ? sp.next : "/dashboard"} />
  </section>);
}
