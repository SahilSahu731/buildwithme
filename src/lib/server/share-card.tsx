import "server-only";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";

export async function shareCard(
  title: string,
  description: string,
  label: string,
) {
  const fontDir = path.join(process.cwd(), "public", "fonts", "og");
  const sans = await readFile(
    path.join(fontDir, "google-sans-flex-semibold.ttf"),
  );
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "68px 80px",
          backgroundColor: "#121211",
          color: "#f6f4ee",
          fontFamily: "Google Sans Flex",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 34,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <svg width="56" height="56" viewBox="0 0 40 40">
              <rect
                x="15"
                y="2.5"
                width="10"
                height="10"
                rx="3"
                fill="#F4EFE6"
              />
              <rect
                x="27.5"
                y="15"
                width="10"
                height="10"
                rx="3"
                fill="#F4EFE6"
              />
              <rect
                x="15"
                y="27.5"
                width="10"
                height="10"
                rx="3"
                fill="#F4EFE6"
              />
              <rect
                x="2.5"
                y="15"
                width="10"
                height="10"
                rx="3"
                fill="#F4EFE6"
              />
              <rect
                x="15"
                y="15"
                width="10"
                height="10"
                rx="3"
                fill="#D97757"
              />
            </svg>
            <span
              style={{
                display: "flex",
                fontSize: 40,
                letterSpacing: "-0.045em",
              }}
            >
              build<span style={{ color: "#e8a084" }}>with</span>me
            </span>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 24,
              color: "#b4b2a9",
              padding: "8px 20px",
              borderRadius: 10,
              border: "2px solid #4a4a45",
            }}
          >
            {label}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              display: "flex",
              fontFamily: "Google Sans Flex",
              fontSize: title.length > 52 ? 60 : 88,
              lineHeight: 1.08,
              letterSpacing: "-0.04em",
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 31,
              lineHeight: 1.32,
              color: "#b4b2a9",
            }}
          >
            {description.slice(0, 145)}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            width: 96,
            height: 6,
            borderRadius: 6,
            backgroundColor: "#c96442",
          }}
        />
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Google Sans Flex", data: sans, weight: 600, style: "normal" },
      ],
    },
  );
}
