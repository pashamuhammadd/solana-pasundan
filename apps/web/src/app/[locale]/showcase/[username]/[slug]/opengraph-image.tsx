import { ImageResponse } from "next/og";
import { createSupabasePublicClient } from "@solana-pasundan/database";

export const alt = "Solana Pasundan showcase project";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Personalized share card per showcase project: title + tagline + author. */
export default async function Image({ params }: { params: Promise<{ username: string; slug: string }> }) {
  const { username, slug } = await params;
  const supabase = createSupabasePublicClient();

  const { data: author } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .eq("username", username)
    .maybeSingle();

  const project = author
    ? (
        await supabase
          .from("showcase_projects")
          .select("title, tagline, tags")
          .eq("profile_id", author.id as string)
          .eq("slug", slug)
          .maybeSingle()
      ).data
    : null;

  const title = project?.title ?? "Showcase";
  const tagline = project?.tagline ?? "Solana Pasundan";
  const tags = ((project?.tags as string[] | undefined) ?? []).slice(0, 4);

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
            "radial-gradient(circle at 15% 15%, rgba(0,182,255,0.35), transparent 45%), radial-gradient(circle at 85% 85%, rgba(153,69,255,0.4), transparent 50%)"
        }}
      >
        <div style={{ display: "flex", fontSize: 24, letterSpacing: 4, color: "#00B6FF" }}>SHOWCASE</div>
        <div style={{ display: "flex", marginTop: 24, fontSize: 58, fontWeight: 800, color: "white" }}>{title}</div>
        <div style={{ display: "flex", marginTop: 16, fontSize: 28, color: "rgba(255,255,255,0.65)" }}>
          {tagline}
        </div>
        {author && (
          <div style={{ display: "flex", marginTop: 20, fontSize: 24, color: "#00FFA3" }}>
            @{author.username as string}
          </div>
        )}
        {tags.length > 0 && (
          <div style={{ display: "flex", marginTop: 32, gap: 12 }}>
            {tags.map((tag) => (
              <div
                key={tag}
                style={{
                  display: "flex",
                  padding: "10px 22px",
                  borderRadius: 999,
                  border: "1px solid rgba(255,255,255,0.2)",
                  fontSize: 20,
                  color: "rgba(255,255,255,0.85)"
                }}
              >
                {tag}
              </div>
            ))}
          </div>
        )}
      </div>
    ),
    { ...size }
  );
}
