/** @jest-environment node */
import { tools } from "@/app/lib/server/mcpPosts";
jest.mock("@/app/lib/db",()=>({db:{}}));
jest.mock("next/cache",()=>({revalidateTag:jest.fn()}));
test("every discoverable tool requires OAuth and mirrors the declared scopes",()=>{
  expect(tools.map(t=>t.name)).toEqual(["list_posts","get_post","create_draft","update_post","publish_draft","list_portfolio_projects","get_portfolio_project","create_portfolio_project","update_portfolio_project"]);
  for(const tool of tools){
    const scopes=tool.annotations.readOnlyHint?["blog:read"]:["blog:read","blog:write"];
    expect(tool.securitySchemes).toEqual([{type:"oauth2",scopes}]);
    expect(tool._meta.securitySchemes).toEqual(tool.securitySchemes);
  }
});
