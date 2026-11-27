import { useState } from "react";
import axios from "axios";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { FileDown, Loader2 } from "lucide-react";

const formatDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const calculateHealth = (repository, commits, pulls, issues, contributors) => {
  const commitScore = Math.min((commits.length / 10) * 100, 100);

  const closedIssues = issues.filter(
    (issue) => issue.state === "closed",
  ).length;

  const issueScore = issues.length ? (closedIssues / issues.length) * 100 : 100;

  const mergedPRs = pulls.filter((pr) => pr.merged).length;

  const pullScore = pulls.length ? (mergedPRs / pulls.length) * 100 : 100;

  const contributorScore = Math.min((contributors.length / 10) * 100, 100);

  let documentationScore = 0;

  if (repository.description) documentationScore += 30;
  if (repository.license) documentationScore += 30;
  if (repository.topics?.length > 0) documentationScore += 40;

  const lastPush = repository.pushedAt ? new Date(repository.pushedAt) : null;

  const daysSincePush = lastPush
    ? (Date.now() - lastPush.getTime()) / (1000 * 60 * 60 * 24)
    : Infinity;

  let maintenanceScore = 20;

  if (daysSincePush <= 30) maintenanceScore = 100;
  else if (daysSincePush <= 90) maintenanceScore = 80;
  else if (daysSincePush <= 180) maintenanceScore = 60;
  else if (daysSincePush <= 365) maintenanceScore = 40;

  const factors = [
    { name: "Commit Activity", score: commitScore, weight: 20 },
    { name: "Issue Management", score: issueScore, weight: 20 },
    { name: "PR Management", score: pullScore, weight: 20 },
    { name: "Contributor Activity", score: contributorScore, weight: 15 },
    { name: "Documentation Signals", score: documentationScore, weight: 10 },
    { name: "Repository Maintenance", score: maintenanceScore, weight: 15 },
  ];

  const totalScore = Math.round(
    factors.reduce(
      (total, factor) => total + (factor.score * factor.weight) / 100,
      0,
    ),
  );

  return { totalScore, factors };
};

export default function ReportGenerator({ repository, apiUrl }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generateReport = async () => {
    if (!repository?.fullName) {
      setError("Please analyze a repository first.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const [owner, repo] = repository.fullName.split("/");

      const baseURL = `${apiUrl}/api/repository/${encodeURIComponent(
        owner,
      )}/${encodeURIComponent(repo)}`;

      // Fetch all analytics directly from the existing backend APIs.
      const [commitResponse, pullResponse, issueResponse, contributorResponse] =
        await Promise.all([
          axios.get(`${baseURL}/commits?limit=10`),
          axios.get(`${baseURL}/pulls`),
          axios.get(`${baseURL}/issues`),
          axios.get(`${baseURL}/contributors`),
        ]);

      const commits = commitResponse.data.commits || [];
      const pulls =
        pullResponse.data.pulls || pullResponse.data.pullRequests || [];
      const issues = issueResponse.data.issues || [];
      const contributors = contributorResponse.data.contributors || [];

      const health = calculateHealth(
        repository,
        commits,
        pulls,
        issues,
        contributors,
      );

      const mergedPRs = pulls.filter((pr) => pr.merged).length;
      const openPRs = pulls.filter((pr) => pr.state === "open").length;
      const closedPRs = pulls.filter(
        (pr) => pr.state === "closed" && !pr.merged,
      ).length;

      const openIssues = issues.filter(
        (issue) => issue.state === "open",
      ).length;

      const closedIssues = issues.filter(
        (issue) => issue.state === "closed",
      ).length;

      const totalContributions = contributors.reduce(
        (total, contributor) => total + (contributor.contributions || 0),
        0,
      );

      const doc = new jsPDF();

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 15;

      const purple = [99, 102, 241];
      const dark = [25, 25, 40];
      const gray = [105, 105, 120];

      // Header and footer on every page.
      const addPageHeader = () => {
        doc.setFillColor(...dark);
        doc.rect(0, 0, pageWidth, 24, "F");

        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.text("RepoPulse", margin, 15);

        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.text("REPOSITORY INTELLIGENCE REPORT", pageWidth - margin, 15, {
          align: "right",
        });
      };

      const addPageFooter = () => {
        const totalPages = doc.internal.getNumberOfPages();

        for (let page = 1; page <= totalPages; page++) {
          doc.setPage(page);

          doc.setDrawColor(220, 220, 230);
          doc.line(
            margin,
            pageHeight - 15,
            pageWidth - margin,
            pageHeight - 15,
          );

          doc.setFontSize(8);
          doc.setTextColor(...gray);

          doc.text("Generated by RepoPulse", margin, pageHeight - 9);
          doc.text(
            `Page ${page} of ${totalPages}`,
            pageWidth - margin,
            pageHeight - 9,
            { align: "right" },
          );
        }
      };

      const addSectionTitle = (title, y) => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.setTextColor(...purple);
        doc.text(title, margin, y);

        doc.setDrawColor(220, 220, 230);
        doc.line(margin, y + 3, pageWidth - margin, y + 3);

        return y + 11;
      };

      const addText = (label, value, x, y) => {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(...gray);
        doc.text(label, x, y);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(...dark);
        doc.text(String(value ?? "N/A"), x, y + 6);
      };

      // PAGE 1: Cover and repository overview.
      addPageHeader();

      doc.setTextColor(...dark);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(23);
      doc.text("Repository Analysis Report", margin, 43);

      doc.setFontSize(15);
      doc.setTextColor(...purple);
      doc.text(repository.fullName, margin, 54);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...gray);
      doc.text(`Generated on ${formatDate(new Date())}`, margin, 63);

      let y = 80;

      y = addSectionTitle("Repository Overview", y);

      const overview = [
        ["Repository", repository.fullName],
        ["Owner", repository.owner?.username],
        ["Primary Language", repository.language || "Not specified"],
        ["Visibility", repository.visibility],
        ["License", repository.license || "Not specified"],
        ["Default Branch", repository.defaultBranch],
        ["Created", formatDate(repository.createdAt)],
        ["Last Updated", formatDate(repository.updatedAt)],
        ["Last Push", formatDate(repository.pushedAt)],
      ];

      autoTable(doc, {
        startY: y,
        head: [["Property", "Repository Details"]],
        body: overview,
        theme: "grid",
        headStyles: { fillColor: dark },
        styles: { fontSize: 9, cellPadding: 3 },
        margin: { left: margin, right: margin },
      });

      y = doc.lastAutoTable.finalY + 12;

      y = addSectionTitle("Repository Statistics", y);

      const statistics = [
        ["Stars", repository.stars ?? 0],
        ["Forks", repository.forks ?? 0],
        ["Open Issues (GitHub)", repository.openIssues ?? 0],
        ["Watchers", repository.watchers ?? 0],
      ];

      const cardWidth = (pageWidth - margin * 2 - 9) / 4;

      statistics.forEach(([label, value], index) => {
        const x = margin + index * (cardWidth + 3);

        doc.setFillColor(243, 243, 250);
        doc.roundedRect(x, y, cardWidth, 23, 3, 3, "F");

        doc.setFontSize(8);
        doc.setTextColor(...gray);
        doc.text(String(label), x + 3, y + 8);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(...dark);
        doc.text(String(value), x + 3, y + 18);
      });

      y += 37;

      y = addSectionTitle("Repository Description", y);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...dark);

      const description = doc.splitTextToSize(
        repository.description || "No repository description available.",
        pageWidth - margin * 2,
      );

      doc.text(description, margin, y);

      y += description.length * 5 + 8;

      if (repository.htmlUrl) {
        doc.setTextColor(...purple);
        doc.setFontSize(9);
        doc.textWithLink("Open repository on GitHub", margin, y, {
          url: repository.htmlUrl,
        });
      }

      // PAGE 2: Commit analytics.
      doc.addPage();
      addPageHeader();

      y = 38;
      y = addSectionTitle("Commit Analytics", y);

      addText("Commits Retrieved", commits.length, margin, y);
      addText(
        "Active Commit Dates",
        new Set(
          commits
            .filter((c) => c.date)
            .map((c) => new Date(c.date).toDateString()),
        ).size,
        margin + 65,
        y,
      );

      y += 20;
      y = addSectionTitle("Recent Commit Activity", y);

      const commitGroups = {};

      commits.forEach((commit) => {
        if (!commit.date) return;

        const label = formatDate(commit.date);
        commitGroups[label] = (commitGroups[label] || 0) + 1;
      });

      const commitChartData = Object.entries(commitGroups);

      if (commitChartData.length) {
        const maxCount = Math.max(...commitChartData.map((item) => item[1]), 1);

        const chartWidth = pageWidth - margin * 2;
        const barGap = 4;
        const barWidth = Math.min(
          18,
          (chartWidth - barGap * commitChartData.length) /
            commitChartData.length,
        );

        const chartBottom = y + 43;

        doc.setDrawColor(220, 220, 230);
        doc.line(margin, chartBottom, pageWidth - margin, chartBottom);

        commitChartData.forEach(([date, count], index) => {
          const x = margin + index * (barWidth + barGap);
          const barHeight = (count / maxCount) * 32;

          doc.setFillColor(...purple);
          doc.rect(x, chartBottom - barHeight, barWidth, barHeight, "F");

          doc.setFontSize(7);
          doc.setTextColor(...dark);
          doc.text(
            String(count),
            x + barWidth / 2,
            chartBottom - barHeight - 2,
            {
              align: "center",
            },
          );

          doc.setTextColor(...gray);
          doc.text(date.slice(0, 6), x + barWidth / 2, chartBottom + 5, {
            align: "center",
          });
        });

        y = chartBottom + 16;
      } else {
        doc.setFontSize(9);
        doc.setTextColor(...gray);
        doc.text("No commit activity available.", margin, y + 8);
        y += 18;
      }

      y = addSectionTitle("Recent Commits", y);

      autoTable(doc, {
        startY: y,
        head: [["Message", "Author", "Date", "Commit ID"]],
        body: commits.map((commit) => [
          commit.message || "No message",
          commit.author || "Unknown",
          formatDate(commit.date),
          commit.shortSha || commit.sha?.slice(0, 7) || "N/A",
        ]),
        theme: "striped",
        headStyles: { fillColor: dark },
        styles: { fontSize: 7, cellPadding: 2, overflow: "linebreak" },
        columnStyles: {
          0: { cellWidth: 75 },
          1: { cellWidth: 35 },
          2: { cellWidth: 30 },
          3: { cellWidth: 35 },
        },
        margin: { left: margin, right: margin },
      });

      // PAGE 3: Pull request analytics.
      doc.addPage();
      addPageHeader();

      y = 38;
      y = addSectionTitle("Pull Request Analytics", y);

      const mergeRate = pulls.length
        ? Math.round((mergedPRs / pulls.length) * 100)
        : 0;

      addText("Total PRs", pulls.length, margin, y);
      addText("Open PRs", openPRs, margin + 55, y);
      addText("Merged PRs", mergedPRs, margin + 110, y);
      addText("Closed Without Merge", closedPRs, margin + 155, y);

      y += 22;

      doc.setFontSize(10);
      doc.setTextColor(...dark);
      doc.text(`Pull Request Merge Rate: ${mergeRate}%`, margin, y);

      doc.setFillColor(235, 235, 245);
      doc.roundedRect(margin, y + 5, pageWidth - margin * 2, 5, 2, 2, "F");

      if (mergeRate > 0) {
        doc.setFillColor(34, 197, 94);
        doc.roundedRect(
          margin,
          y + 5,
          ((pageWidth - margin * 2) * mergeRate) / 100,
          5,
          2,
          2,
          "F",
        );
      }

      y += 22;
      y = addSectionTitle("Recent Pull Requests", y);

      autoTable(doc, {
        startY: y,
        head: [["Title", "Author", "Number", "Status", "Created"]],
        body: pulls.map((pr) => [
          pr.title || "Untitled",
          pr.author || "Unknown",
          `#${pr.number ?? "N/A"}`,
          pr.merged ? "Merged" : pr.state || "Unknown",
          formatDate(pr.createdAt),
        ]),
        theme: "striped",
        headStyles: { fillColor: dark },
        styles: { fontSize: 8, cellPadding: 3, overflow: "linebreak" },
        margin: { left: margin, right: margin },
      });

      // PAGE 4: Issue analytics.
      doc.addPage();
      addPageHeader();

      y = 38;
      y = addSectionTitle("Issue Analytics", y);

      const closureRate = issues.length
        ? Math.round((closedIssues / issues.length) * 100)
        : 0;

      addText("Issues Retrieved", issues.length, margin, y);
      addText("Open Issues", openIssues, margin + 65, y);
      addText("Closed Issues", closedIssues, margin + 130, y);

      y += 22;

      doc.setFontSize(10);
      doc.setTextColor(...dark);
      doc.text(`Issue Closure Rate: ${closureRate}%`, margin, y);

      doc.setFillColor(235, 235, 245);
      doc.roundedRect(margin, y + 5, pageWidth - margin * 2, 5, 2, 2, "F");

      if (closureRate > 0) {
        doc.setFillColor(34, 197, 94);
        doc.roundedRect(
          margin,
          y + 5,
          ((pageWidth - margin * 2) * closureRate) / 100,
          5,
          2,
          2,
          "F",
        );
      }

      y += 22;
      y = addSectionTitle("Recent Issues", y);

      autoTable(doc, {
        startY: y,
        head: [["Title", "Author", "Number", "Status", "Created"]],
        body: issues.map((issue) => [
          issue.title || "Untitled",
          issue.author || "Unknown",
          `#${issue.number ?? "N/A"}`,
          issue.state || "Unknown",
          formatDate(issue.createdAt),
        ]),
        theme: "striped",
        headStyles: { fillColor: dark },
        styles: { fontSize: 8, cellPadding: 3, overflow: "linebreak" },
        margin: { left: margin, right: margin },
      });

      // PAGE 5: Contributor analytics.
      doc.addPage();
      addPageHeader();

      y = 38;
      y = addSectionTitle("Contributor Analytics", y);

      addText("Contributors Retrieved", contributors.length, margin, y);
      addText(
        "Total Contributions",
        totalContributions.toLocaleString(),
        margin + 80,
        y,
      );

      y += 22;
      y = addSectionTitle("Contributor Rankings", y);

      autoTable(doc, {
        startY: y,
        head: [["Rank", "Username", "Contributions", "Share"]],
        body: [...contributors]
          .sort((a, b) => b.contributions - a.contributions)
          .map((contributor, index) => [
            `#${index + 1}`,
            contributor.username || "Unknown",
            contributor.contributions ?? 0,
            `${
              totalContributions
                ? (
                    (contributor.contributions / totalContributions) *
                    100
                  ).toFixed(1)
                : 0
            }%`,
          ]),
        theme: "striped",
        headStyles: { fillColor: dark },
        styles: { fontSize: 9, cellPadding: 3 },
        margin: { left: margin, right: margin },
      });

      // PAGE 6: Repository health.
      doc.addPage();
      addPageHeader();

      y = 38;
      y = addSectionTitle("Repository Health Analysis", y);

      const scoreLabel =
        health.totalScore >= 80
          ? "Excellent"
          : health.totalScore >= 60
            ? "Good"
            : health.totalScore >= 40
              ? "Moderate"
              : "Needs Improvement";

      doc.setFillColor(243, 243, 250);
      doc.roundedRect(margin, y, pageWidth - margin * 2, 42, 4, 4, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(27);
      doc.setTextColor(...purple);
      doc.text(`${health.totalScore}/100`, pageWidth / 2, y + 19, {
        align: "center",
      });

      doc.setFontSize(11);
      doc.setTextColor(...dark);
      doc.text(scoreLabel, pageWidth / 2, y + 31, {
        align: "center",
      });

      y += 55;
      y = addSectionTitle("Health Score Breakdown", y);

      autoTable(doc, {
        startY: y,
        head: [["Health Factor", "Score", "Weight"]],
        body: health.factors.map((factor) => [
          factor.name,
          `${Math.round(factor.score)}/100`,
          `${factor.weight}%`,
        ]),
        theme: "grid",
        headStyles: { fillColor: dark },
        styles: { fontSize: 9, cellPadding: 4 },
        margin: { left: margin, right: margin },
      });

      y = doc.lastAutoTable.finalY + 12;

      doc.setFontSize(8);
      doc.setTextColor(...gray);

      const note = doc.splitTextToSize(
        "Note: RepoPulse calculates an indicative repository health score using the latest retrieved commit, pull request, issue and contributor data, along with repository metadata. This is a project-specific estimate and is not an official GitHub score. Some analytics are based on the limited sample returned by the APIs.",
        pageWidth - margin * 2,
      );

      doc.text(note, margin, y);

      // Add footer and save.
      addPageFooter();

      const safeName = repository.fullName.replace(/[^a-z0-9-_]/gi, "_");

      doc.save(`RepoPulse_${safeName}_Report.pdf`);
    } catch (err) {
      console.error("PDF generation error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to generate PDF report.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={generateReport}
        disabled={loading || !repository}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            Generating Report...
          </>
        ) : (
          <>
            <FileDown size={18} />
            Download PDF Report
          </>
        )}
      </button>

      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}
