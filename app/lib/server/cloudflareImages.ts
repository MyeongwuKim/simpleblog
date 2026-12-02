/** Cloudflare가 삭제를 확인했거나 이미 이미지가 없으면 성공으로 처리한다. */
export async function deleteCloudflareImage(imageId: string) {
  const accountId = process.env.CF_ACCOUNT;
  const apiToken = process.env.CF_TOKEN;
  if (!accountId || !apiToken) throw new Error("Cloudflare 이미지 설정이 없습니다.");

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/images/v1/${encodeURIComponent(imageId)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${apiToken}` },
      signal: AbortSignal.timeout(5_000),
    }
  );
  if (response.status === 404) return;
  if (!response.ok) throw new Error(`Cloudflare 이미지 삭제 실패 (HTTP ${response.status})`);

  const result: { success?: boolean } = await response.json();
  if (!result.success) throw new Error("Cloudflare가 이미지 삭제를 확인하지 않았습니다.");
}
