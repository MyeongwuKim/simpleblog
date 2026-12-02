import { NextRequest, NextResponse } from "next/server";
import { db } from "@/app/lib/db";
import { deleteCloudflareImage } from "@/app/lib/server/cloudflareImages";

/** 글 이미지의 ID와 크기를 기록한 뒤에만 브라우저에 업로드 URL을 반환한다. */
export const POST = async (req: NextRequest) => {
  try {
    const postUpload = req.nextUrl.searchParams.get("scope") === "post";
    const size: { width: number; height: number } | null = postUpload ? await req.json() : null;
    if (postUpload && (!size || !Number.isInteger(size.width) || size.width <= 0 ||
        !Number.isInteger(size.height) || size.height <= 0)) {
      return NextResponse.json({ ok: false, error: "이미지 크기가 올바르지 않습니다." }, { status: 400 });
    }

    const version = postUpload ? "v2" : "v1";
    const fetchUrl = `https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT}/images/${version}/direct_upload`;
    const form = postUpload ? new FormData() : undefined;
    form?.set("requireSignedURLs", "false");
    const cfRes = await fetch(fetchUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.CF_TOKEN}`,
        ...(!postUpload && { "Content-Type": "application/json" }),
      },
      body: form,
    });
    const response: {
      success?: boolean;
      result?: { id?: string; uploadURL?: string };
      errors?: { message?: string }[];
    } = await cfRes.json();

    if (!cfRes.ok || !response?.success || !response?.result?.uploadURL) {
      const message =
        response?.errors?.[0]?.message ??
        "이미지 업로드 URL 생성에 실패하였습니다.";
      return NextResponse.json({ ok: false, error: message }, { status: 502 });
    }

    if (size) {
      const { id: imageId, uploadURL } = response.result;
      if (!imageId) {
        return NextResponse.json({ ok: false, error: "이미지 ID를 받지 못했습니다." }, { status: 502 });
      }

      try {
        const image = await db.image.create({ data: { imageId, postId: null, ...size } });
        return NextResponse.json({ ok: true, uploadURL, image });
      } catch (error) {
        // 파일 전송 전 DB 등록에 실패하면 발급한 Cloudflare 초안의 정리를 시도한다.
        await deleteCloudflareImage(imageId).catch((cleanupError) => {
          console.error("Cloudflare 업로드 초안 정리 실패", imageId, cleanupError);
        });
        throw error;
      }
    }

    return NextResponse.json({
      ok: true,
      ...response.result,
    });
  } catch {
    return NextResponse.json({
      ok: false,
      error: "이미지 서버와 통신중 오류가 발생하였습니다.",
    });
  }
};

export const DELETE = async (req: NextRequest) => {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { ok: false, error: "id required" },
      { status: 400 }
    );
  }

  try {
    fetch(
      `https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT}/images/v1/${id}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${process.env.CF_TOKEN}`,
        },
      }
    );
    return NextResponse.json({
      ok: true,
    });
  } catch (e: unknown) {
    if (e instanceof Error) {
      return NextResponse.json(
        { ok: false, error: e.message },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { ok: false, error: "Unknown error" },
      { status: 500 }
    );
  }
};
// async function handler(req: NextApiRequest, res: NextApiResponse) {
//   try {
//     let response;
//     let fetchUrl = `https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT}/images/v1/direct_upload`;

//     if (req.method == "DELETE") {
//       let { imageId } = JSON.parse(req.body);
//       fetchUrl = `https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT}/images/v1/${imageId}`;
//     }
//     response = await (
//       await fetch(fetchUrl, {
//         method: req.method,
//         headers: {
//           "Content-Type": "application/json",
//           Authorization: `Bearer ${process.env.CF_TOKEN}`,
//         },
//       })
//     ).json();

//     res.json({
//       ok: true,
//       ...response.result,
//     });
//   } catch {
//     res.json({
//       ok: false,
//       error: "이미지 서버와 통신중 오류가 발생하였습니다.",
//     });
//   }
// }
