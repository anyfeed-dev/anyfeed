import { expect, test } from "bun:test";
import { buildNpmFeed } from "../src/modules/npm-version/route";

test("legacy npm licenses keep the full release history and normalize to a string", () => {
  const name = "is-number";
  const { items } = buildNpmFeed(name, {
    name,
    time: {
      created: "2013-09-01T00:00:00Z",
      "0.1.0": "2013-09-01T00:00:00Z",
      "0.1.1": "2013-10-01T00:00:00Z",
      "1.0.0": "2014-01-01T00:00:00Z",
      "7.0.0": "2018-01-01T00:00:00Z",
      modified: "2020-01-01T00:00:00Z",
    },
    versions: {
      "0.1.0": { name, version: "0.1.0" },
      "0.1.1": { name, version: "0.1.1", license: null },
      "1.0.0": { name, version: "1.0.0", license: { type: "MIT", url: "https://example.org/LICENSE" } },
      "7.0.0": { name, version: "7.0.0", license: "MIT" },
    },
  });

  expect(items.map(({ id, _license }) => [id, _license])).toEqual([
    ["7.0.0", "MIT"],
    ["1.0.0", "MIT"],
    ["0.1.1", undefined],
    ["0.1.0", undefined],
  ]);
});

test("a regular npm package keeps its license expression and release link", () => {
  const name = "example";
  const license = "(Apache-2.0 OR MIT)";
  const result = buildNpmFeed(name, {
    name,
    time: { "1.2.3": "2025-01-02T00:00:00Z" },
    versions: { "1.2.3": { name, version: "1.2.3", license } },
  });
  expect(result.items[0]).toMatchObject({
    title: "example@1.2.3",
    url: "https://www.npmjs.com/package/example/v/1.2.3",
    _license: license,
  });
});
