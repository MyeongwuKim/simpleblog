import { fireEvent, render, screen } from "@testing-library/react";
import PortfolioImageField from "@/app/portfolio/_components/portfolioImageField";
import { CLOUDFLARE_IMAGE_DELIVERY_BASE } from "@/app/hooks/useUtil";

test("이미지 주소 입력 없이 저장된 파일을 표시하고 새 파일로 교체할 수 있다", () => {
  const onChange = jest.fn();
  render(<PortfolioImageField label="대표 이미지" value={{ url: "/portfolio/simpleblog/posts.webp" }} onChange={onChange} />);
  expect(screen.getByRole("img", { name: "대표 이미지 미리보기" })).toBeInTheDocument();
  expect(screen.getByText("등록된 이미지")).toBeInTheDocument();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  const file = new File(["sample"], "image.webp", { type: "image/webp" });
  fireEvent.change(screen.getByLabelText("대표 이미지 파일 선택"), { target: { files: [file] } });
  expect(onChange).toHaveBeenCalledWith({ url: "", file });
});

test("기존 Cloudflare 원본은 작은 미리보기로 표시하고 실패 시 원본을 복구한다", () => {
  const onChange = jest.fn();
  const url = `${CLOUDFLARE_IMAGE_DELIVERY_BASE}/b8cdd11c-2baa-4a2e-a4b9-4d1fae0990a9/public`;
  render(<PortfolioImageField label="대표 이미지" value={{ url }} onChange={onChange} />);
  const image = screen.getByRole("img", { name: "대표 이미지 미리보기" });
  expect(image).toHaveAttribute("src", url.replace(/public$/, "thumbnail"));
  fireEvent.error(image);
  expect(image).toHaveAttribute("src", url);
  expect(onChange).not.toHaveBeenCalled();
});
