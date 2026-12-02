import { strict as assert } from "node:assert";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const origin = process.env.FRONT_AGENT_URL || "http://127.0.0.1:5713";
const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
const session = {
  user: {
    id: 1,
    username: "heima",
    email: "heima@example.com",
    displayName: "QA user",
  },
};
const product = {
  id: "item-1",
  product_id: 7,
  plan_id: "plan-1",
  name: "QA医疗保障",
  category: "medical",
  status: "uninsured",
  annual_premium_budget: 3000,
  recommendation_reason: "QA推荐理由",
};
const interrupt = {
  plan: {
    id: "plan-1",
    name: "QA家庭保障方案",
    annual_premium_budget: 3000,
    summary: "QA方案摘要",
    items: [product],
  },
  confirm_info: "请确认QA方案",
  action: ["approve", "reject"],
};
function history() {
  return {
    thread_id: "thread-1",
    messages: [
      {
        role: "assistant",
        content: "住院责任请查看[S1]。",
        additional_info: {
          sources: {
            S1: {
              clause_name: "QA医疗保险条款",
              clause_no: "QA-001",
              section_path: ["保障责任", "住院医疗"],
              content:
                "## 住院医疗\n\n住院责任保障符合合同约定的合理医疗费用。",
            },
          },
        },
      },
      {
        role: "assistant",
        content: "这是推荐方案。",
        additional_info: {
          plan_items: [
            product,
            {
              ...product,
              id: "item-2",
              name: "QA已投保产品",
              status: "insured",
            },
          ],
        },
      },
      {
        role: "assistant",
        content: "这是您的保单。",
        additional_info: {
          policies: [
            {
              id: "policy-1",
              policy_number: "QA-POLICY-001",
              status: "active",
              insured_name: "QA被保人",
              effective_at: "2026-01-01",
              expires_at: "2027-01-01",
              policy_snapshot: {
                product_name: "QA快照产品",
                category: "medical",
              },
              coverage_snapshot: { annual_limit: 1000000 },
              premium_amount: 3000,
            },
          ],
        },
      },
    ],
    interrupt,
  };
}
async function shown(locator) {
  await locator.waitFor({ state: "visible", timeout: 10000 });
}
const failures = [];
for (const mobile of [false, true]) {
  const label = mobile ? "mobile" : "pc",
    base = mobile ? "/m" : "";
  const context = await browser.newContext({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const requests = [],
    errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request(),
      path = new URL(request.url()).pathname,
      method = request.method();
    requests.push({
      path,
      method,
      body: request.postDataJSON(),
      user: request.headers()["x-user-id"],
      authorization: request.headers().authorization,
    });
    const json = (body, status = 200) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    if (path === "/api/v1/auth/login")
      return json({ ...session, access_token: "qa-access-token", expires_in: 1800 });
    if (path === "/api/v1/auth/register") return json(session.user, 201);
    if (path === "/api/v1/auth/request-password-reset") return json({ message: "OK" }, 202);
    if (path === "/api/v1/auth/change-password" || path === "/api/v1/auth/logout")
      return route.fulfill({ status: 204 });
    if (path === "/api/v1/auth/reset-password") return route.fulfill({ status: 204 });
    if (path === "/api/v1/products") return json([]);
    if (path === "/api/v1/chat-threads")
      return json([
        {
          id: "thread-1",
          title: "QA历史会话",
          created_at: "2026-01-01T10:00:00Z",
          updated_at: "2026-01-01T10:00:00Z",
        },
      ]);
    if (path.endsWith("/messages")) return json(history());
    if (path === "/api/v1/insurance-plans/plan-1")
      return json({
        id: "plan-1",
        items: [product, { ...product, id: "item-2", status: "insured" }],
      });
    if (path.endsWith("/insured") && method === "PATCH")
      return json({ status: "insured" });
    if (path === "/api/v1/chat")
      return route.fulfill({
        status: 200,
        contentType: "text/event-stream",
        body: 'event: message\ndata: "QA已收到您的决定"\n\n',
      });
    return route.fulfill({
      status: 404,
      contentType: "application/json",
      body: '{"detail":"Unexpected mocked API"}',
    });
  });
  try {
    // Explicit API mocks: these checks do not claim live backend integration.
    await page.goto(
      `${origin}${base}/apply?product_id=7&plan_id=plan-1&item_id=item-1`,
    );
    await shown(page.getByRole("heading", { name: "欢迎来到安心保" }));
    assert.match(page.url(), /redirect=/);
    assert.equal(new URL(page.url()).pathname, `${base}/login`);
    await page.getByRole("link", { name: "注册账号" }).click();
    await page.getByLabel("用户名").fill("heima");
    await page.getByLabel("邮箱").fill("heima@example.com");
    await page.getByLabel("密码", { exact: true }).fill("qa-example-2026");
    await page.getByLabel("确认密码").fill("qa-example-2026");
    await page.getByRole("button", { name: "注册账号" }).click();
    await shown(page.getByText("注册成功，请登录。"));
    await page.getByRole("link", { name: "忘记密码？" }).click();
    await page.getByLabel("邮箱").fill("heima@example.com");
    await page.getByRole("button", { name: "发送重置邮件" }).click();
    await shown(page.getByText("如果该邮箱关联有效账号，重置凭证将发送到该邮箱。"));
    await page.getByLabel("邮件重置凭证").fill("qa-reset-token");
    await page.getByLabel("新密码").fill("qa-updated-2026");
    await page.getByLabel("确认密码").fill("qa-updated-2026");
    await page.getByRole("button", { name: "重置密码" }).click();
    await shown(page.getByText("密码已重置，请使用新密码登录。"));
    assert.deepEqual(requests.find(r => r.path.endsWith("/reset-password"))?.body, {
      token: "qa-reset-token", new_password: "qa-updated-2026",
    });
    await page.getByLabel("用户名").fill("heima");
    await page.getByLabel("密码", { exact: true }).fill("qa-updated-2026");
    await page.getByRole("button", { name: "登录", exact: true }).click();
    await page.waitForURL((url) => url.pathname === `${base}/apply`);
    assert.equal(new URL(page.url()).searchParams.get("plan_id"), "plan-1");
    assert.equal(new URL(page.url()).searchParams.get("item_id"), "item-1");
    for (let step = 0; step < 4; step++)
      await page.getByRole("button", { name: "下一步", exact: true }).click();
    await page.getByRole("button", { name: "支付", exact: true }).click();
    await shown(page.getByRole("heading", { name: "投保成功", exact: true }));
    const patch = requests.find(
      (r) => r.method === "PATCH" && r.path.endsWith("/insured"),
    );
    assert.equal(
      patch?.path,
      "/api/v1/insurance-plans/plan-1/items/item-1/insured",
    );
    assert.equal(patch?.user, "1");
    console.log(
      `PASS ${label}: login continuation and five-step insured PATCH`,
    );

    await page.goto(`${origin}${base}/advisor`);
    await shown(page.getByText("QA快照产品", { exact: true }));
    await shown(page.getByText("QA-POLICY-001", { exact: true }));
    await shown(page.getByText("¥1,000,000", { exact: true }));
    await shown(page.getByText("QA家庭保障方案", { exact: true }));
    const insuredCard = page
      .locator(".additional-product-card")
      .filter({ hasText: "QA已投保产品" });
    assert.equal(await insuredCard.locator("button").count(), 0);
    await page.locator(".source-list button").click();
    await shown(page.getByRole("dialog", { name: "条款引用" }));
    await shown(page.getByText("QA-001", { exact: true }));
    await page
      .locator(".source-drawer")
      .getByRole("button", { name: "关闭", exact: true })
      .click();
    await page
      .getByRole("button", { name: "确认保存方案", exact: true })
      .click();
    await shown(page.getByText("QA已收到您的决定", { exact: true }));
    assert.deepEqual(
      requests.filter((r) => r.path === "/api/v1/chat").at(-1)?.body,
      { thread_id: "thread-1", decision: { action: "approve" } },
    );
    console.log(
      `PASS ${label}: history, source drawer, product/policy snapshots, insured action and approve decision`,
    );

    await page.reload();
    await page.getByRole("button", { name: "继续调整", exact: true }).click();
    const reject = page
      .locator(".el-dialog, .mobile-sheet")
      .filter({ hasText: "取消保存方案" });
    await reject.locator("textarea").fill("QA预算需要调整");
    await reject.getByRole("button", { name: "提交", exact: true }).click();
    await shown(page.getByText("QA已收到您的决定", { exact: true }));
    assert.deepEqual(
      requests.filter((r) => r.path === "/api/v1/chat").at(-1)?.body,
      {
        thread_id: "thread-1",
        decision: { action: "reject", reject_reason: "QA预算需要调整" },
      },
    );
    console.log(`PASS ${label}: reject decision reason`);

    await page.getByRole("button", { name: "主题", exact: true }).click();
    await page
      .getByRole("menuitemradio", { name: "炫酷紫", exact: true })
      .click();
    assert.equal(
      await page.locator("html").getAttribute("data-theme"),
      "purple",
    );
    await page.getByRole("button", { name: "语言", exact: true }).click();
    await page
      .getByRole("menuitemradio", { name: "English", exact: true })
      .click();
    await shown(
      page.getByRole("button", { name: "Back to marketplace", exact: true }),
    );
    await page.reload();
    assert.equal(await page.locator("html").getAttribute("lang"), "en-US");
    assert.equal(
      await page.locator("html").getAttribute("data-theme"),
      "purple",
    );
    assert.equal(
      await page.evaluate(
        () => matchMedia("(prefers-reduced-motion: reduce)").matches,
      ),
      true,
    );
    const motion = await page
      .locator(".thread-item")
      .first()
      .evaluate((el) => ({
        transition: getComputedStyle(el).transitionDuration,
        animation: getComputedStyle(el).animationDuration,
      }));
    assert.ok(
      motion.transition.split(",").every((v) => parseFloat(v) <= 0.01),
      `reduced transition: ${motion.transition}`,
    );
    assert.ok(
      motion.animation.split(",").every((v) => parseFloat(v) <= 0.01),
      `reduced animation: ${motion.animation}`,
    );
    await page.getByRole("button", { name: "Language", exact: true }).click();
    await page.getByRole("menuitemradio", { name: "简体中文", exact: true }).click();
    await page.goto(`${origin}${base || "/"}`);
    await page.getByRole("link", { name: /修改密码/ }).click();
    await page.getByLabel("当前密码").fill("qa-updated-2026");
    await page.getByLabel("新密码").fill("qa-changed-2026");
    await page.getByLabel("确认密码").fill("qa-changed-2026");
    await page.getByRole("button", { name: "修改密码" }).click();
    await shown(page.getByText("密码已修改，请重新登录。"));
    const change = requests.find(r => r.path.endsWith("/change-password"));
    assert.equal(change?.authorization, "Bearer qa-access-token");
    assert.deepEqual(change?.body, { current_password: "qa-updated-2026", new_password: "qa-changed-2026" });

    await page.getByLabel("密码", { exact: true }).fill("qa-changed-2026");
    await page.getByRole("button", { name: "登录", exact: true }).click();
    const logoutRequest = page.waitForRequest((request) => new URL(request.url()).pathname.endsWith("/auth/logout"));
    await page.getByRole("button", { name: "退出", exact: true }).click();
    await page.waitForURL((url) => url.pathname === `${base}/login`);
    assert.equal(await page.evaluate(() => localStorage.getItem("insurance-mall-auth-v2")), null);
    await logoutRequest;
    await shown(page.getByRole("button", { name: "登录", exact: true }));
    assert.equal(requests.find(r => r.path.endsWith("/logout"))?.authorization, "Bearer qa-access-token");
    console.log(`PASS ${label}: password change and sign out`);

    assert.deepEqual(errors, []);
    console.log(
      `PASS ${label}: persisted locale/theme and reduced motion; no page errors`,
    );
  } catch (error) {
    failures.push(`${label}: ${error.stack}`);
    console.error(`FAIL ${label}: ${error.message}`);
  }
  await context.close();
}
await browser.close();
if (failures.length) {
  console.error(failures.join("\n\n"));
  process.exitCode = 1;
} else console.log("All browser flows passed with mocked APIs.");
