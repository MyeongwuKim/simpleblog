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

test("미리보기를 클릭하면 썸네일 대신 원본을 열고 닫아도 입력값을 변경하지 않는다", () => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } },
    close: { configurable: true, value: function (this: HTMLDialogElement) { this.removeAttribute("open"); } },
  });
  const url = `${CLOUDFLARE_IMAGE_DELIVERY_BASE}/b8cdd11c-2baa-4a2e-a4b9-4d1fae0990a9/public`;
  const onChange = jest.fn();
  render(<PortfolioImageField label="대표 이미지" value={{ url }} onChange={onChange} />);
  const opener = screen.getByRole("button", { name: "대표 이미지 확대 보기" });
  opener.focus();
  fireEvent.click(opener);
  expect(screen.getByRole("dialog", { name: "대표 이미지 확대 보기" })).toBeInTheDocument();
  expect(screen.getByRole("img", { name: "대표 이미지 원본 이미지" })).toHaveAttribute("src", url);
  fireEvent.click(screen.getByRole("button", { name: "확대 이미지 닫기" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(opener).toHaveFocus();
  expect(onChange).not.toHaveBeenCalled();
});
