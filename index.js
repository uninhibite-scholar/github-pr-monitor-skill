#!/usr/bin/env node

/**
 * GitHub PR Quality Monitor
 * 
 * Monitors GitHub Pull Request quality, CI status, and review progress.
 * Provides daily reports and real-time alerts.
 */

const { execSync } = require('child_process');

class GitHubPRMonitor {
  constructor(config) {
    this.config = config;
    this.githubUsername = config.githubUsername;
    this.repositories = config.repositories || [];
    this.alertChannel = config.alertChannel || 'feishu';
    this.alertTarget = config.alertTarget;
    this.dailyReportTime = config.dailyReportTime || '09:00';
    this.timezone = config.timezone || 'Asia/Hong_Kong';
  }

  /**
   * Fetch all open PRs for the user
   */
  async fetchUserPRs() {
    const prs = [];
    
    for (const repo of this.repositories) {
      try {
        const result = execSync(
          `gh pr list --repo ${repo} --author ${this.githubUsername} --state open --json number,title,statusCheckRollup,reviews --jq '.'`,
          { encoding: 'utf8' }
        );
        
        const repoPRs = JSON.parse(result);
        prs.push(...repoPRs.map(pr => ({ ...pr, repository: repo })));
      } catch (error) {
        console.error(`Failed to fetch PRs from ${repo}:`, error.message);
      }
    }
    
    return prs;
  }

  /**
   * Analyze CI status for a PR
   */
  analyzeCIStatus(pr) {
    if (!pr.statusCheckRollup || pr.statusCheckRollup.length === 0) {
      return { status: 'unknown', passed: 0, failed: 0, total: 0 };
    }

    const passed = pr.statusCheckRollup.filter(c => c.conclusion === 'SUCCESS').length;
    const failed = pr.statusCheckRollup.filter(c => c.conclusion === 'FAILURE').length;
    const total = pr.statusCheckRollup.length;

    return {
      status: failed > 0 ? 'failed' : (passed === total ? 'passed' : 'running'),
      passed,
      failed,
      total
    };
  }

  /**
   * Analyze review status for a PR
   */
  analyzeReviewStatus(pr) {
    if (!pr.reviews || pr.reviews.length === 0) {
      return { status: 'waiting', approved: false, changesRequested: false };
    }

    const latestReviews = {};
    pr.reviews.forEach(review => {
      const author = review.user.login;
      if (!latestReviews[author] || new Date(review.submittedAt) > new Date(latestReviews[author].submittedAt)) {
        latestReviews[author] = review;
      }
    });

    const reviews = Object.values(latestReviews);
    const approved = reviews.some(r => r.state === 'APPROVED');
    const changesRequested = reviews.some(r => r.state === 'CHANGES_REQUESTED');

    return {
      status: approved ? 'approved' : (changesRequested ? 'changes_requested' : 'waiting'),
      approved,
      changesRequested,
      reviewCount: reviews.length
    };
  }

  /**
   * Generate daily report
   */
  async generateDailyReport() {
    const prs = await this.fetchUserPRs();
    
    const report = {
      date: new Date().toLocaleDateString('zh-CN', { timeZone: this.timezone }),
      total: prs.length,
      passed: 0,
      failed: 0,
      waiting: 0,
      approved: 0,
      prs: []
    };

    for (const pr of prs) {
      const ciStatus = this.analyzeCIStatus(pr);
      const reviewStatus = this.analyzeReviewStatus(pr);

      if (ciStatus.status === 'passed') report.passed++;
      if (ciStatus.status === 'failed') report.failed++;
      if (reviewStatus.status === 'waiting') report.waiting++;
      if (reviewStatus.approved) report.approved++;

      report.prs.push({
        number: pr.number,
        title: pr.title,
        repository: pr.repository,
        ci: ciStatus,
        review: reviewStatus
      });
    }

    return report;
  }

  /**
   * Format report for display
   */
  formatReport(report) {
    let message = `📊 GitHub PR 日报 - ${report.date}\n\n`;
    message += `总计：${report.total} 个开放 PR\n`;
    message += `✅ 通过 CI：${report.passed} 个\n`;
    message += `❌ CI 失败：${report.failed} 个\n`;
    message += `⏳ 等待审核：${report.waiting} 个\n`;
    message += `✅ 已批准：${report.approved} 个\n\n`;
    
    message += `详细状态：\n`;
    report.prs.forEach((pr, index) => {
      const ciIcon = pr.ci.status === 'passed' ? '✅' : (pr.ci.status === 'failed' ? '❌' : '⏳');
      const reviewIcon = pr.review.approved ? '✅' : (pr.review.changesRequested ? '⚠️' : '⏳');
      message += `${index + 1}. #${pr.number} - ${pr.title} ${ciIcon}\n`;
    });

    return message;
  }

  /**
   * Check for CI failures and send alerts
   */
  async checkCIFailures() {
    const prs = await this.fetchUserPRs();
    const failures = [];

    for (const pr of prs) {
      const ciStatus = this.analyzeCIStatus(pr);
      if (ciStatus.status === 'failed') {
        failures.push({
          number: pr.number,
          title: pr.title,
          repository: pr.repository,
          failedChecks: pr.statusCheckRollup.filter(c => c.conclusion === 'FAILURE')
        });
      }
    }

    return failures;
  }

  /**
   * Format failure alert
   */
  formatFailureAlert(failure) {
    let message = `🚨 PR #${failure.number} CI 失败\n\n`;
    message += `标题：${failure.title}\n`;
    message += `仓库：${failure.repository}\n\n`;
    message += `失败检查：\n`;
    
    failure.failedChecks.forEach(check => {
      message += `- ${check.name}: ${check.conclusion}\n`;
    });

    message += `\n查看详情：https://github.com/${failure.repository}/pull/${failure.number}`;
    
    return message;
  }
}

module.exports = GitHubPRMonitor;
