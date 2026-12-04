/** 저장·삭제 성공 문구는 대상과 완료된 작업을 명시한다. 화면과 API에서 함께 사용한다. */
export const feedback = {
  portfolioCreated: "포트폴리오를 등록했습니다.",
  portfolioUpdated: "포트폴리오를 수정했습니다.",
  portfolioFailed: "포트폴리오를 저장하지 못했습니다. 다시 시도해 주세요.",
  postCreated: "글을 작성했습니다.",
  postUpdated: "글을 수정했습니다.",
  postDeleted: "글을 삭제했습니다.",
  draftSaved: "임시글을 저장했습니다.",
  draftDeleted: "임시글을 삭제했습니다.",
  collectionCreated: "컬렉션을 등록했습니다.",
  collectionUpdated: "컬렉션을 수정했습니다.",
  collectionDeleted: "컬렉션을 삭제했습니다.",
  commentCreated: "방명록을 등록했습니다.",
  commentDeleted: "방명록을 삭제했습니다.",
  tagDeleted: "태그를 삭제했습니다.",
  profileUpdated: "프로필을 저장했습니다.",
  unexpected: "오류가 발생했습니다. 다시 시도해 주세요.",
} as const;
