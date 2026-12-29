import { fireEvent, render, screen } from "@testing-library/react";
import PortfolioCardGrid from "@/app/portfolio/_components/portfolioCardGrid";
import { portfolioProjects } from "@/app/portfolio/projects";

test("목록은 입력 순서와 기술 스택 3개를 보여주고 상세에는 원본 프로젝트를 전달한다", () => {
  const first = { ...portfolioProjects[0], stack: [] };
  const second = { ...first, id: "second", name: "두 번째 프로젝트", description: "긴 프로젝트 설명 ".repeat(50), stack: ["React", "TypeScript", "Expo", "Prisma"] };
  const onOpen = jest.fn();
  render(<PortfolioCardGrid projects={[first, second]} onOpen={onOpen} />);
  const cards = screen.getAllByRole("button", { name: /상세 보기/ });
  expect(cards).toHaveLength(2);
  expect(cards[0]).toHaveAccessibleName(first.name + " 상세 보기");
  expect(cards[1]).toHaveAccessibleName(second.name + " 상세 보기");
  expect(screen.getAllByRole("list", { name: "기술 스택" })).toHaveLength(1);
  expect(screen.getAllByRole("listitem").map(item => item.textContent)).toEqual(second.stack.slice(0, 3));
  fireEvent.click(cards[1]);
  expect(onOpen).toHaveBeenCalledWith(second);
});
