# GitHub PR Quality Monitor Skill

## Description
Monitor GitHub Pull Request quality, CI status, and review progress. Automatically push daily reports and real-time alerts to designated channels.

## Features
- ✅ Monitor all open PRs for a user/organization
- 📊 Track CI status (passed/failed/running)
- 👀 Monitor review status (waiting/approved/changes requested)
- 📈 Quality metrics (code coverage, test results)
- 🔔 Real-time alerts for CI failures and review feedback
- 📅 Daily summary reports

## Configuration

Add to your `openclaw.json`:

```json
{
  "skills": {
    "github-pr-monitor": {
      "enabled": true,
      "config": {
        "githubUsername": "your-username",
        "repositories": ["owner/repo1", "owner/repo2"],
        "alertChannel": "feishu",
        "alertTarget": "chat:oc_xxx",
        "dailyReportTime": "09:00",
        "timezone": "Asia/Hong_Kong"
      }
    }
  }
}
```

## Usage

### Manual Check
```
检查我所有 PR 的状态
```

### Daily Report
Automatically sends a summary every day at configured time.

### Real-time Alerts
Automatically alerts when:
- CI fails on any PR
- New review comment received
- PR is approved or changes requested
- PR is merged or closed

## Example Output

### Daily Report
```
📊 GitHub PR 日报 - 2026-03-11

总计：10 个开放 PR
✅ 通过 CI：10 个
⏳ 等待审核：10 个
❌ 失败：0 个

详细状态：
1. #42811 - media parser 重复变量修复 ✅
2. #42812 - 飞书 receive_id_type 配置 ✅
3. #42813 - Telegram 错误消息改进 ✅
...

建议行动：
- 所有 PR 已通过 CI，等待官方审核
- 预计合并时间：1-24 小时
```

### Real-time Alert
```
🚨 PR #42811 CI 失败

失败原因：
- build-artifacts: Cannot find name 'process'
- check: Test suite failed

建议修复：
1. 检查 @types/node 依赖
2. 修复测试用例

查看详情：https://github.com/owner/repo/pull/42811
```

## Implementation Details

### Core Functions
- `fetchUserPRs()`: Fetch all open PRs for user
- `checkCIStatus()`: Check CI status for each PR
- `checkReviewStatus()`: Check review status
- `generateReport()`: Generate daily report
- `sendAlert()`: Send real-time alerts
- `scheduleDailyReport()`: Schedule daily reports

### Data Sources
- GitHub REST API v3
- GitHub GraphQL API
- GitHub CLI (`gh`)

### Dependencies
- `gh` CLI (required)
- GitHub API token (auto-configured from `gh`)

## Installation

```bash
# Install from ClawHub (recommended)
npx clawhub install github-pr-monitor

# Or manual install
cd ~/.openclaw/skills
git clone https://github.com/your-username/github-pr-monitor-skill.git
```

## Testing

```bash
# Run tests
cd ~/.openclaw/skills/github-pr-monitor
npm test

# Manual test
gh pr list --repo openclaw/openclaw --author uninhibite-scholar --state open
```

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## License

MIT License - feel free to use and modify!

## Author

Created by OpenClaw Assistant
GitHub: @uninhibite-scholar

## Version History

- v1.0.0 (2026-03-11): Initial release
  - Basic PR monitoring
  - Daily reports
  - Real-time alerts
  - CI status tracking
