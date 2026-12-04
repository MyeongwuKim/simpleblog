import { uploadPostImage } from "@/app/lib/fetchers/uploadPostImage";

const previewUrl = "blob:test-image";
const createObjectURL = jest.fn(() => previewUrl);
const revokeObjectURL = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  jest.replaceProperty(process, "env", { ...process.env, NEXT_PUBLIC_DEMO: undefined });
  Object.defineProperties(URL, {
    createObjectURL: { configurable: true, value: createObjectURL },
    revokeObjectURL: { configurable: true, value: revokeObjectURL },
  });
});

afterEach(() => {
  Reflect.deleteProperty(URL, "createObjectURL");
  Reflect.deleteProperty(URL, "revokeObjectURL");
  jest.restoreAllMocks();
});

function mockImageSize() {
  const image = document.createElement("img");
  Object.defineProperties(image, {
    naturalWidth: { value: 320 },
    naturalHeight: { value: 180 },
  });
  jest.spyOn(window, "Image").mockImplementation(() => image);
  return image;
}

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status });
}

test("이미지 정보를 먼저 등록하고 Cloudflare에 파일을 전송한 뒤 결과를 반환한다", async () => {
  const image = mockImageSize();
  const file = new File(["image"], "photo.png", { type: "image/png" });
  const metadata = { imageId: "cloudflare-image", width: 320, height: 180 };
  const savedImage = { id: "registered-image", ...metadata };
  const uploadUrl = "https://upload.example.test/image";
  const fetchMock = jest.spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(jsonResponse({ ok: true, uploadURL: uploadUrl, image: savedImage }))
    .mockResolvedValueOnce(jsonResponse({ result: { id: metadata.imageId } }));

  const onPreview = jest.fn();
  const upload = uploadPostImage(file, onPreview);
  expect(onPreview).toHaveBeenCalledWith(previewUrl);
  expect(revokeObjectURL).not.toHaveBeenCalled();
  image.dispatchEvent(new Event("load"));

  await expect(upload).resolves.toEqual(savedImage);
  expect(fetchMock).toHaveBeenNthCalledWith(1, "/api/upload?scope=post", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ width: 320, height: 180 }),
  });
  expect(fetchMock).toHaveBeenNthCalledWith(2, uploadUrl, {
    method: "POST",
    body: expect.any(FormData),
  });
  const form = fetchMock.mock.calls[1][1]?.body as FormData;
  expect(form.get("file")).toBeInstanceOf(File);
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(revokeObjectURL).toHaveBeenCalledWith(previewUrl);
});

test("이미지 선등록이 실패하면 파일을 전송하지 않고 임시 미리보기 URL을 해제한다", async () => {
  const image = mockImageSize();
  const fetchMock = jest.spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(jsonResponse({ ok: false, error: "등록 실패" }, 500));

  const upload = uploadPostImage(new File(["image"], "photo.png"), jest.fn());
  image.dispatchEvent(new Event("load"));

  await expect(upload).rejects.toThrow("등록 실패");
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(revokeObjectURL).toHaveBeenCalledWith(previewUrl);
});

test("10MB를 초과하면 미리보기나 업로드 요청을 만들지 않는다", async () => {
  const file = new File([], "large.png");
  Object.defineProperty(file, "size", { value: 10 * 1024 * 1024 + 1 });
  const onPreview = jest.fn();
  const fetchMock = jest.spyOn(globalThis, "fetch");

  await expect(uploadPostImage(file, onPreview)).rejects.toThrow("이미지는 10MB 이하로 선택해 주세요.");
  expect(onPreview).not.toHaveBeenCalled();
  expect(createObjectURL).not.toHaveBeenCalled();
  expect(fetchMock).not.toHaveBeenCalled();
});
