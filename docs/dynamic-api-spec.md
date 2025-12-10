# Dynamic API 设计规范

## 概述

`/_/dynamic` API 允许通过 JSON 配置动态请求和处理 Feed 数据。相比于 `/_/request` API 只能请求单一 module，Dynamic API 支持更复杂的数据获取、筛选、转换和合并操作。

## 请求格式

支持 GET 和 POST 两种方式：

### GET 请求

```
GET /_/dynamic?request={JSON}&format={format}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `request` | string (JSON) | 是 | URL 编码的 JSON 配置对象 |
| `format` | string | 否 | 输出格式，可选 `atom` 或 `jsonfeed`，默认 `atom` |

### POST 请求

```
POST /_/dynamic?format={format}
Content-Type: application/json

{request JSON}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `format` | query string | 否 | 输出格式，可选 `atom` 或 `jsonfeed`，默认 `atom` |
| body | JSON | 是 | Request JSON 配置对象 |

---

## Request JSON 设计

### 设计原则

1. **渐进式复杂度**：简单场景保持简洁，复杂场景通过组合实现
2. **声明式语法**：描述「要什么」而非「怎么做」
3. **可扩展性**：预留扩展字段，便于后续添加新功能
4. **类型安全**：字段类型明确，易于校验

### 整体结构

```typescript
type DynamicRequest = {
  /** 数据源配置 */
  source: Source;
  
  /** 可选：管道操作（筛选、转换等）- Phase 2 */
  pipeline?: PipelineStep[];
  
  /** 可选：输出配置 */
  output?: OutputConfig;
};
```

---

## Phase 1: 单一 Module 请求

第一阶段实现基础的单 module 请求功能，与 `/_/request` 功能对等。

### Source 类型定义

```typescript
type Source = ModuleSource;

/** 从已注册的 module 获取数据 */
type ModuleSource = {
  type: "module";
  /** Module ID，对应 /_/modules 返回的 id */
  id: string;
  /** 传递给 module 的参数 */
  params?: Record<string, unknown>;
};
```

### OutputConfig 类型定义

```typescript
type OutputConfig = {
  /** 限制返回的条目数量 */
  limit?: number;
};
```

### 示例

**最简请求**：请求一个无参数的 module

```json
{
  "source": {
    "type": "module",
    "id": "example-feed"
  }
}
```

**带参数请求**：

```json
{
  "source": {
    "type": "module",
    "id": "github-trending",
    "params": {
      "language": "typescript",
      "since": "weekly"
    }
  }
}
```

**限制返回条目数**：

```json
{
  "source": {
    "type": "module",
    "id": "hackernews-best"
  },
  "output": {
    "limit": 10
  }
}
```

**GET 请求 URL 示例**：

```
GET /_/dynamic?request=%7B%22source%22%3A%7B%22type%22%3A%22module%22%2C%22id%22%3A%22github-trending%22%7D%7D&format=jsonfeed
```

**POST 请求示例**：

```bash
curl -X POST '/_/dynamic?format=jsonfeed' \
  -H 'Content-Type: application/json' \
  -d '{"source":{"type":"module","id":"github-trending"},"output":{"limit":10}}'
```

---

## Phase 2: 筛选与转换（规划中）

第二阶段将支持对获取到的 Feed 数据进行筛选和转换操作。

### Pipeline 类型定义

```typescript
type PipelineStep = FilterStep | TransformStep | SortStep | LimitStep;

/** 筛选条件 */
type FilterStep = {
  type: "filter";
  /** 筛选条件 */
  conditions: FilterCondition[];
  /** 条件组合方式，默认 "and" */
  logic?: "and" | "or";
};

type FilterCondition = {
  /** 要筛选的字段路径，如 "title", "authors[0].name" */
  field: string;
  /** 操作符 */
  operator: "eq" | "ne" | "contains" | "startsWith" | "endsWith" | "gt" | "lt" | "gte" | "lte" | "regex" | "exists";
  /** 比较值 */
  value?: unknown;
};

/** 字段转换 */
type TransformStep = {
  type: "transform";
  /** 转换操作列表 */
  operations: TransformOperation[];
};

type TransformOperation = {
  /** 目标字段 */
  target: string;
  /** 转换类型 */
  action: "set" | "rename" | "delete" | "template";
  /** 来源字段（用于 rename）或模板字符串 */
  source?: string;
  /** 固定值（用于 set） */
  value?: unknown;
};

/** 排序 */
type SortStep = {
  type: "sort";
  /** 排序字段 */
  field: string;
  /** 排序方向，默认 "desc" */
  order?: "asc" | "desc";
};

/** 限制数量 */
type LimitStep = {
  type: "limit";
  /** 最大条目数 */
  count: number;
  /** 起始偏移量 */
  offset?: number;
};
```

### 示例

**筛选特定标签的条目**：

```json
{
  "source": {
    "type": "module",
    "id": "hackernews-best"
  },
  "pipeline": [
    {
      "type": "filter",
      "conditions": [
        { "field": "title", "operator": "contains", "value": "AI" }
      ]
    },
    {
      "type": "limit",
      "count": 10
    }
  ]
}
```

**按时间排序并限制数量**：

```json
{
  "source": {
    "type": "module",
    "id": "rss-feed"
  },
  "pipeline": [
    {
      "type": "sort",
      "field": "datePublished",
      "order": "desc"
    },
    {
      "type": "limit",
      "count": 20
    }
  ]
}
```

---

## Phase 3: 多源合并（规划中）

第三阶段将支持从多个 module 获取数据并合并成一个 Feed。

### 扩展 Source 类型

```typescript
type Source = ModuleSource | MergeSource;

/** 合并多个数据源 */
type MergeSource = {
  type: "merge";
  /** 要合并的数据源列表 */
  sources: Source[];
  /** 合并策略 */
  strategy?: MergeStrategy;
};

type MergeStrategy = {
  /** 合并方式 */
  mode: "concat" | "interleave" | "dedupe";
  /** 去重字段（当 mode 为 "dedupe" 时） */
  dedupeKey?: string;
  /** 合并后的排序字段 */
  sortBy?: string;
  /** 排序方向 */
  sortOrder?: "asc" | "desc";
};
```

### 示例

**合并多个 RSS 源**：

```json
{
  "source": {
    "type": "merge",
    "sources": [
      { "type": "module", "id": "hackernews-best" },
      { "type": "module", "id": "reddit-programming" },
      { "type": "module", "id": "lobsters" }
    ],
    "strategy": {
      "mode": "interleave",
      "sortBy": "datePublished",
      "sortOrder": "desc"
    }
  },
  "output": {
    "limit": 50
  }
}
```

**合并并去重**：

```json
{
  "source": {
    "type": "merge",
    "sources": [
      { "type": "module", "id": "source-a" },
      { "type": "module", "id": "source-b" }
    ],
    "strategy": {
      "mode": "dedupe",
      "dedupeKey": "url"
    }
  }
}
```

---

## 完整类型定义

```typescript
// ===== 主类型 =====
type DynamicRequest = {
  source: Source;
  pipeline?: PipelineStep[];
  output?: OutputConfig;
};

// ===== Source 类型 =====
type Source = ModuleSource | MergeSource;

type ModuleSource = {
  type: "module";
  id: string;
  params?: Record<string, unknown>;
};

type MergeSource = {
  type: "merge";
  sources: Source[];
  strategy?: MergeStrategy;
};

type MergeStrategy = {
  mode: "concat" | "interleave" | "dedupe";
  dedupeKey?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
};

// ===== Pipeline 类型 =====
type PipelineStep = FilterStep | TransformStep | SortStep | LimitStep;

type FilterStep = {
  type: "filter";
  conditions: FilterCondition[];
  logic?: "and" | "or";
};

type FilterCondition = {
  field: string;
  operator: "eq" | "ne" | "contains" | "startsWith" | "endsWith" 
          | "gt" | "lt" | "gte" | "lte" | "regex" | "exists";
  value?: unknown;
};

type TransformStep = {
  type: "transform";
  operations: TransformOperation[];
};

type TransformOperation = {
  target: string;
  action: "set" | "rename" | "delete" | "template";
  source?: string;
  value?: unknown;
};

type SortStep = {
  type: "sort";
  field: string;
  order?: "asc" | "desc";
};

type LimitStep = {
  type: "limit";
  count: number;
  offset?: number;
};

// ===== Output 类型 =====
type OutputConfig = {
  limit?: number;
};
```

---

## 错误处理

API 返回标准 JSON 错误响应：

```json
{
  "error": "错误类型",
  "message": "详细错误信息",
  "path": "发生错误的 JSON 路径（如适用）"
}
```

### 常见错误码

| HTTP 状态码 | 错误类型 | 说明 |
|-------------|----------|------|
| 400 | `invalid_json` | JSON 解析失败 |
| 400 | `invalid_schema` | JSON 结构不符合规范 |
| 400 | `missing_request` | 缺少 request 参数 |
| 404 | `module_not_found` | 指定的 module ID 不存在 |
| 500 | `execution_error` | module 执行过程中出错 |

---

## 实现路线图

- [x] Phase 0: 设计文档
- [x] Phase 1: 单一 Module 请求（MVP）
- [ ] Phase 2: 筛选与转换
- [ ] Phase 3: 多源合并

---

## 与现有 API 对比

| 功能 | `/_/request` | `/_/dynamic` |
|------|--------------|--------------|
| 请求单一 module | ✅ | ✅ |
| 限制返回条目数 | ❌ | ✅ |
| 筛选条目 | ❌ | ✅ (Phase 2) |
| 转换字段 | ❌ | ✅ (Phase 2) |
| 合并多个 module | ❌ | ✅ (Phase 3) |

`/_/request` 适合简单的单一 module 调用，`/_/dynamic` 适合需要数据处理的复杂场景。
