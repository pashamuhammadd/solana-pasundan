import { ImageResponse } from "next/og";
import { createSupabasePublicClient } from "@solana-pasundan/database";

export const alt = "Solana Pasundan builder profile";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ROLE_LABEL: Record<string, string> = {
  developer: "Developer",
  designer: "Designer",
  animator: "Animator",
  content_creator: "Content Creator",
  founder: "Founder",
  investor: "Investor",
  student: "Student",
  other: "Builder"
};

/**
 * Personalized share card per builder — display name + role + skill tags
 * on the same brand gradient as the default image. Uses the cookie-free
 * public client since image routes don't carry the requesting user's
 * session (and don't need it — profiles are public-read).
 */
export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const supabase = createSupabasePublicClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, username, role_category, skill_tags")
    .eq("username", username)
    .maybeSingle();

  const displayName = profile?.display_name ?? username;
  const roleLabel = ROLE_LABEL[profile?.role_category as string] ?? "Builder";
  const skills = ((profile?.skill_tags as string[] | undefined) ?? []).slice(0, 4);

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          backgroundColor: "#0D0D0D",
          backgroundImage:
            "radial-gradient(circle at 80% 15%, rgba(153,69,255,0.4), transparent 45%), radial-gradient(circle at 10% 90%, rgba(0,255,163,0.3), transparent 50%)"
        }}
      >
        <div style={{ display: "flex", fontSize: 24, letterSpacing: 4, color: "#00FFA3" }}>SOLANA PASUNDAN</div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 64, fontWeight: 800, color: "white" }}>
          {displayName}
        </div>
        <div style={{ display: "flex", marginTop: 12, fontSize: 30, color: "rgba(255,255,255,0.6)" }}>
          @{profile?.username ?? username} · {roleLabel}
        </div>
        {skills.length > 0 && (
          <div style={{ display: "flex", marginTop: 36, gap: 12 }}>
            {skills.map((skill) => (
              <div
                key={skill}
                style={{
                  display: "flex",
                  padding: "10px 22px",
                  borderRadius: 999,
                  border: "1px solid rgba(255,255,255,0.2)",
                  fontSize: 22,
                  color: "rgba(255,255,255,0.85)"
                }}
              >
                {skill}
              </div>
            ))}
          </div>
        )}
      </div>
    ),
    { ...size }
  );
}
