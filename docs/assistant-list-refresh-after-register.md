# 注册后助手列表刷新

本文档说明「接入新助手」注册成功后，控制台 / 助手管理页的助手列表如何保证立即展示新登记助手的实现方式。

---

## 一、背景与现象

用户完成「接入新助手」向导并提交登记后，会跳转到控制台（或助手管理页）。此前存在现象：**跳转后的助手列表未包含刚登记的助手**，需要手动刷新页面或再次进入该页才能看到新项。

---

## 二、原因分析

1. **未触发刷新**  
   注册成功后仅执行路由跳转（如 `navigate('/dashboard')`），未向目标页传递「需要重新拉取列表」的信号，目标页无法得知应发起一次新的 `GET /api/assistants`。

2. **列表只在挂载时拉取**  
   控制台（Dashboard）与助手管理页（AssistantManage）中，`getAssistants()` 均在 `useEffect(..., [])` 内调用，即仅在组件**首次挂载**时请求一次。从「接入新助手」页返回时，若目标页已挂载过（或路由未导致其重新挂载），该 effect 不会再次执行，列表不会更新。

---

## 三、方案选型

| 方案 | 说明 | 取舍 |
|------|------|------|
| **导航 state 触发刷新** | 注册成功后 `navigate(path, { state: { refreshAssistants: true } })`，目标页根据 `location.state` 执行一次 refetch 并清空 state | 采用：无全局状态、不改变现有路由结构、实现简单、易扩展（如将来改跳转到助手管理页） |
| 路由 key 强制重挂载 | 给目标页组件加 key，注册后改变 key 迫使组件卸载再挂载，从而重新执行 `useEffect([])` | 会带来整页重挂载，状态丢失，且依赖「从哪来的」信息，不采用 |
| 全局事件 / Context | 注册成功发事件或更新 Context，列表页订阅并 refetch | 需引入全局状态或事件总线，本场景仅两页需要，过度设计，不采用 |

因此采用 **React Router 的 navigation state**：由向导带 state 跳转，目标页消费 state 后 refetch 并清空 state，避免重复刷新。

---

## 四、实现说明

### 4.1 流程

```mermaid
sequenceDiagram
  participant User
  participant Wizard
  participant Router
  participant Dashboard

  User->>Wizard: 完成注册
  Wizard->>Wizard: registerAssistant()
  Wizard->>Router: navigate("/dashboard", { state: { refreshAssistants: true } })
  Router->>Dashboard: 渲染，location.state 有 refreshAssistants
  Dashboard->>Dashboard: useEffect 发现 state，getAssistants()
  Dashboard->>Dashboard: setAssistants(...)，navigate(..., { replace: true, state: {} })
  User->>User: 看到更新后的列表
```

### 4.2 三处改动

| 位置 | 改动要点 |
|------|----------|
| **AssistantWizard**（`src/app/pages/AssistantWizard.tsx`） | 注册成功后由 `navigate('/dashboard')` 改为 `navigate('/dashboard', { state: { refreshAssistants: true } })`。 |
| **Dashboard**（`src/app/pages/Dashboard.tsx`） | 使用 `useLocation()`；新增 `useEffect`，依赖 `[location.pathname, location.state, navigate]`。当 `location.pathname === '/dashboard'` 且 `location.state?.refreshAssistants === true` 时：调用 `getAssistants()` 更新 `assistants`，随后 `navigate(location.pathname, { replace: true, state: {} })` 清空 state，避免再次进入页面时误触发刷新。 |
| **AssistantManage**（`src/app/pages/AssistantManage.tsx`） | 同样使用 `useLocation()`；新增 `useEffect`，当 `location.pathname === '/dashboard/assistants'` 且 `location.state?.refreshAssistants === true` 时执行相同 refetch + 清空 state 逻辑，便于今后若将注册成功跳转改为「助手管理」页时列表也会更新。 |

### 4.3 关键代码位置

- **传 state**：`AssistantWizard.tsx` 中提交按钮的 `onClick` 内，`registerAssistant()` 成功后的 `navigate` 调用。
- **消费 state（Dashboard）**：`Dashboard.tsx` 中在首屏拉取列表的 `useEffect` 之后，新增的、依赖 `location.pathname` / `location.state` 的 `useEffect`。
- **消费 state（AssistantManage）**：`AssistantManage.tsx` 中在首屏拉取列表的 `useEffect` 之后，同上逻辑的 `useEffect`。

清空 state 使用 `navigate(pathname, { replace: true, state: {} })`，避免在 history 中保留 `refreshAssistants`，防止用户后退或再次进入时重复触发 refetch。

---

## 五、验证步骤

1. 打开控制台（`/dashboard`）或助手管理页（`/dashboard/assistants`），记下当前助手列表条数或最后一项。
2. 进入「接入新助手」（`/dashboard/assistants/new`），完成向导并提交登记。
3. 确认跳转回目标页后，**列表立即包含新登记的助手**，无需手动刷新。
4. 再次进入同一页或刷新浏览器，列表正常展示，且不会出现重复请求或异常（因 state 已被清空）。

---

## 六、扩展

若将来希望注册成功后直接进入「助手管理」页而非控制台，只需在向导中将 `navigate` 目标改为 `/dashboard/assistants`，并同样传入 `state: { refreshAssistants: true }`。AssistantManage 已具备根据该 state 执行 refetch 的逻辑，无需再改 refetch 实现。
