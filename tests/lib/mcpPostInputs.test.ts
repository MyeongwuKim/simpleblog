/** @jest-environment node */
import { postId, expectedDate, validateSlug, tagNames, unchangedMedia, previewFor, validateKeys } from "@/app/lib/server/mcpPostInputs";
test("ObjectId and version token inputs are validated",()=>{
  expect(postId("0123456789abcdef01234567")).toBe("0123456789abcdef01234567");
  expect(()=>postId("bad")).toThrow();
  expect(expectedDate("2026-03-01T12:00:00.000Z").toISOString()).toBe("2026-03-01T12:00:00.000Z");
  expect(()=>expectedDate("yesterday")).toThrow();
});
test("safe slug and bounded tags",()=>{
  expect(validateSlug("react-캐시")).toBe("react-캐시");
  expect(()=>validateSlug("../private")).toThrow();
  expect(tagNames(["React","React","Next.js"])).toEqual(["React","Next.js"]);
  expect(()=>tagNames([])).toThrow();
});
test("existing Cloudflare references cannot be added or lost",()=>{
  const image="![image](https://imagedelivery.net/account/id/public)";
  expect(()=>unchangedMedia(image,"수정한 글\n"+image)).not.toThrow();
  expect(()=>unchangedMedia(image,"삭제")).toThrow();
  expect(()=>unchangedMedia("",image)).toThrow();
});
test("preview and unknown fields",()=>{
  expect(previewFor("# 제목\n본문")).toBe("제목 본문");
  expect(()=>validateKeys({isTemp:false},["title"])).toThrow();
});
