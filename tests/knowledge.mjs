// Knowledge channels: the twelve sub channels of Bilibili's knowledge
// category, each a search for its subject. Offline: the visitor ID, WBI keys
// and the search endpoint are faked.
// node --experimental-vm-modules tests/knowledge.mjs
import assert from "node:assert/strict";
import { load } from "./harness.mjs";

const channels = [
  ["应试教育", "应试教育"],
  ["非应试语言学习", "语言学习"],
  ["大学专业知识", "大学专业"],
  ["商业财经", "商业财经"],
  ["社会观察", "社会观察"],
  ["时政解读", "时政解读"],
  ["人文历史", "人文历史"],
  ["设计艺术", "设计艺术"],
  ["心理杂谈", "心理"],
  ["职场发展", "职场"],
  ["科学科普", "科普"],
  ["其他知识杂谈", "冷知识"],
];

const search = (keyword, page) => {
  const at = channels.findIndex((c) => c[1] === keyword);
  assert.ok(at >= 0, `unexpected search: ${keyword}`);
  const result = Array.from({ length: 20 }, (_, i) => ({
    bvid: `BV1k${String(at).padStart(2, "0")}${String(page).padStart(2, "0")}${String(i).padStart(2, "0")}`,
    title: `<em class="keyword">${keyword}</em> 的第 ${page}-${i} 个视频`,
    pic: `https://i0.hdslb.com/bfs/archive/${at}${page}${i}.jpg`,
    author: `UP ${at}`,
    duration: "12:34",
    mid: 1000 + at,
  }));
  return { code: 0, data: { page: page, numPages: 2, result } };
};

const fetch = async (url) => {
  const u = new URL(url);
  if (u.pathname === "/x/frontend/finger/spi") return { ok: true, json: async () => ({ code: 0, data: { b_3: "buvid", b_4: "buvid4" } }) };
  if (u.pathname === "/x/web-interface/nav") {
    return { ok: true, json: async () => ({ code: 0, data: { wbi_img: { img_url: "https://i0.hdslb.com/bfs/wbi/721e1c1f1c1c.png", sub_url: "https://i0.hdslb.com/bfs/wbi/1c1c1c1c1c1c.png" } } }) };
  }
  if (u.pathname === "/x/web-interface/wbi/search/type") {
    const keyword = u.searchParams.get("keyword");
    const page = Number(u.searchParams.get("page"));
    return { ok: true, json: async () => search(keyword, page) };
  }
  throw new Error(`unexpected request: ${url}`);
};

const { api } = await load({ fetch });

const page = await api.browse({ page: "knowledge" });
assert.equal(page.title, "知识");
assert.equal(page.sections.length, 12, "all twelve channels listed");
for (const [i, section] of page.sections.entries()) {
  assert.equal(section.title, channels[i][0]);
  assert.equal(section.morePage, `knowledge:${["exam", "lang_skill", "campus", "business", "social_observation", "politics", "humanity_history", "design", "psychology", "career", "science", "other"][i]}`);
  assert.equal(section.albums.length, 8);
  assert.ok(!section.albums[0].name.includes("<em"), "search highlight stripped");
}

const one = await api.browse({ page: "knowledge:science" });
assert.equal(one.title, "科学科普");
assert.equal(one.sections[0].albums.length, 40, "two pages of twenty");
const exam = await api.browse({ page: "knowledge:exam" });
assert.equal(exam.title, "应试教育");
await assert.rejects(api.browse({ page: "knowledge:nope" }), (e) => e.code === "unavailable");

console.log("knowledge: ok");
