import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { initial, storageKey } from '../src/layout.ts'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const mobile = { width: 390, height: 844 }

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('京都春日漫游')).toBeVisible()
})

test('drag and configure a layout, import in a separate mobile context and reset', async ({ page, browser }) => {
  await button(page, '自定义布局').click()
  const rows = page.locator('.order').first().locator('.order-row')
  await rows.nth(1).dragTo(rows.first())
  await expect(rows.first()).toContainText('进行中')
  await button(page, '隐藏记忆').click()
  await button(page, '概览靠左').click()
  await button(page, '外观').click()
  await button(page, '深色').click()
  await button(page, '鸢紫').click()
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, '导出').click()])
  const file = await download.path()
  const exported = JSON.parse(await readFile(file, 'utf8'))
  expect(exported).toEqual({ ...initial, side: 'left', theme: 'dark', accent: 'iris',
    navigation: ['runs','chat','actions','memories'], rail: ['runs','actions'] })
  await button(page, '保存布局').click()
  await page.reload()
  await expect(page.getByRole('heading', { name: '进行中' })).toBeVisible()

  const phone = await browser.newPage({ viewport: mobile, hasTouch: true, isMobile: true })
  await phone.goto(page.url())
  await button(phone, '自定义布局').tap()
  await phone.getByLabel('选择布局文件').setInputFiles(file)
  await expect(phone.getByText(/已载入预览/)).toBeVisible()
  await button(phone, '保存布局').tap()
  await phone.reload()
  await expect(phone.getByRole('heading', { name: '进行中' })).toBeVisible()
  await expect(phone.locator('.app')).toHaveAttribute('data-theme','dark')
  await button(phone, '打开概览').tap()
  await expect(phone.getByRole('dialog').locator('.widget')).toHaveCount(1)
  await button(phone, '关闭').tap()
  await button(phone, '自定义布局').tap()
  await button(phone, '手机').tap()
  await phone.getByLabel('跟随桌面顺序').uncheck()
  await button(phone, '上移对话').tap()
  await button(phone, '保存布局').tap()
  await phone.reload()
  await expect(phone.getByText('京都春日漫游')).toBeVisible()
  await phone.setViewportSize({ width: 1280, height: 800 })
  await phone.reload()
  await expect(phone.getByRole('heading', { name: '进行中' })).toBeVisible()
  await button(phone, '自定义布局').click()
  await button(phone, '恢复初始').click()
  await button(phone, '保存布局').click()
  expect(await phone.evaluate(key => JSON.parse(localStorage.getItem(key)!), storageKey)).toEqual(initial)
  await phone.close()
})

test('invalid imports and preview cancellation do not alter saved layout', async ({ page }) => {
  await button(page, '自定义布局').click()
  await page.getByLabel('选择布局文件').setInputFiles({
    name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...initial, token: 'never' })),
  })
  await expect(page.getByText(/未知字段/)).toBeVisible()
  await button(page, '外观').click()
  await button(page, '海蓝').click()
  await button(page, '取消').click()
  await expect(page.locator('.app')).toHaveAttribute('data-accent','pine')
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBeNull()
})

test('conversation, context, approval and memory work across viewport changes', async ({ page }) => {
  await page.setViewportSize(mobile)
  await page.getByText('东山漫步').click()
  await expect(page.getByRole('dialog')).toContainText('町家咖啡馆')
  await button(page, '关闭').click()
  await button(page, '打开导航').click()
  await button(page, '新建对话').click()
  await page.getByLabel('消息', {exact:true}).fill('/help')
  await button(page, '发送').click()
  await expect(page.locator('.answer')).toContainText('试试 /runs')
  await button(page, '等我处理').click()
  await page.getByText('更新旅行偏好').click()
  await button(page, '采用建议').click()
  await button(page, '确认采用建议').click()
  await expect(page.locator('main')).toContainText('暂无记录')
  await button(page, '记忆').click()
  await expect(page.locator('main')).toContainText('旅行偏好 · v3')
  await button(page, '进行中').click()
  await page.getByText('查询京都樱花花期').click()
  await expect(page.getByRole('dialog')).toContainText('MacBook')
  await button(page, '关闭').click()
  await page.setViewportSize({ width: 1280, height: 720 })
  await expect(page.getByRole('heading')).toHaveText('进行中')
  await page.getByText('京都春日旅行计划').click()
  await expect(page.getByText('京都春日漫游')).toBeVisible()
})

test('phone, tablet, landscape and desktop fit without sideways scrolling', async ({ page }) => {
  for (const [width, height] of [[320,568],[390,844],[740,360],[768,1024],[1100,730],[1440,900]]) {
    await page.setViewportSize({ width, height })
    for (const label of ['对话', '进行中', '等我处理', '记忆']) {
      await button(page, label).click()
      const overflow = await page.locator('main, .stream, .panel-page, .trip, .bottom, .topbar').evaluateAll(
        elements => elements.filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.className))
      expect(overflow, width + 'px ' + label).toEqual([])
    }
    await button(page, '自定义布局').click()
    await expect(button(page, '保存布局')).toBeInViewport()
    await button(page, '取消').click()
  }
})

test('top navigation, pointer and keyboard resizing persist without changing mobile tabs', async ({page}) => {
  await button(page, '自定义布局').click()
  await button(page, '顶部横栏').click()
  await button(page, '保存布局').click()
  const separator = page.getByRole('separator')
  const rect = (await separator.boundingBox())!
  await page.mouse.move(rect.x, rect.y + 100)
  await page.mouse.down()
  await page.mouse.move(rect.x - 20, rect.y + 100, { steps: 5 })
  await page.mouse.up()
  await expect(separator).toHaveAttribute('aria-valuenow', '332')
  await separator.press('ArrowRight')
  await page.reload()
  await expect(separator).toHaveAttribute('aria-valuenow', '324')
  await expect(page.locator('.app')).toHaveAttribute('data-nav', 'top')
  await page.setViewportSize({ width: 768, height: 820 })
  await expect(button(page, '工作空间')).toBeInViewport()
  await button(page, '搜索对话').click()
  await page.getByRole('searchbox').fill('京都')
  await page.getByRole('dialog').getByText('京都春日旅行计划').click()
  await page.setViewportSize(mobile)
  await expect(page.locator('.bottom nav button')).toHaveCount(4)
})

test('leaving a slow conversation keeps a single pending message until the reply arrives', async ({ page }) => {
  let delivered = false
  let resume!: () => void
  const held = new Promise<void>(resolve => { resume = resolve })
  await page.route('**/v1/**', async route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/v1/hello') return route.fulfill({ json: {
      protocol_generation: 2, min_app_version: '0.2.0', workspace_id: 'mock', node_id: 'node', role_mode: 'supervisor_and_executor',
    } })
    if (path === '/v1/conversations') return route.fulfill({ json: [{ conversation_id: 'a', title: '慢速连接' }] })
    if (path.endsWith('/messages')) {
      if (route.request().method() === 'POST') {
        await held
        delivered = true
        return route.fulfill({ json: {} })
      }
      if (delivered) return route.fulfill({ json: [
        { seq_no: 1, sender_role: 'user', content: '等待这条回复', created_at: 1 },
        { seq_no: 2, sender_role: 'assistant', content: '已处理完成', created_at: 2 },
      ] })
    }
    return route.fulfill({ json: [] })
  })
  await button(page, '演示').click()
  await page.getByLabel('工作空间令牌').fill('simulated')
  await button(page, '连接核心').click()
  await expect(page.getByRole('heading', { name: '慢速连接' })).toBeVisible()
  const input = page.getByRole('textbox', { name: '消息' })
  await input.fill('等待这条回复')
  await button(page, '发送').click()
  await expect(page.getByText('Tarla 正在回复…')).toBeVisible()
  try {
    await button(page, '记忆').click()
    await expect(page.getByRole('heading', { name: '记忆' })).toBeVisible()
    await button(page, '对话').click()
    await expect(input).toBeDisabled()
    await expect(page.getByText('等待这条回复')).toHaveCount(1)
  } finally { resume() }
  await expect(page.getByText('已处理完成')).toBeVisible()
  await expect(input).toHaveValue('')
  await expect(input).toBeEnabled()
})
