# What the Vibe Coding Study for 2027 found about replacing SaaS

By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · December 23, 2026

The strongest candidate is a paid workflow your team understands well enough to test and narrow enough for someone else to maintain. Before the renewal, identify the charge you can remove, run the replacement alongside the old tool, and ask a colleague to handle an exception. Each step tells you something a working demo alone cannot establish.

Our [Vibe Coding Study for 2027 (PDF)](https://ohmyho.st/research/vibe-coding-study-2027.pdf) examined public evidence available through November 30, 2026. We use *vibe coding* to mean describing software in ordinary language and revising it mainly by trying the result. A developer who reads every generated change can use the same tools. Keeping those practices distinct helps explain why widespread use of coding assistants tells us little on its own about how much business software will move in-house.

Consider a team that pays for software to manage the cards it uses for online subscriptions. You might expect the hard part of replacing it to be issuing cards. For one software consultancy, its existing bank already offered that capability. The useful work was connecting cards and spending limits to the place where staff already recorded which tools they used. The wider product could go because the team could name what it would miss. [Buildo’s account of the change](https://www.buildo.com/blog-posts/vibe-engineering-our-way-out-of-a-saas)

## What builders said they were replacing

Stack Overflow asked what people had built or planned to build. Of the {{ number 13338 }} people who answered that question, {{ number 8398 }} selected internal tools for their team and {{ number 2482 }} selected replacements for paid vendors. People could choose several answers. A team tool could also be a vendor replacement, and ticking a box could describe a plan. In a follow-up, {{ number 1349 }} reported using AI to build a replacement in the preceding year. The survey did not check what happened to their contracts. [Stack Overflow’s 2026 Build vs. AI questions and results](https://survey.stackoverflow.co/2026/technology/data#build-vs-ai)

This distinction matters when someone proposes rebuilding the feature that triggered a price increase. If customer support still needs the vendor’s basic plan, the saving might be the price difference between tiers. If the contract covers several departments at a fixed price until renewal, moving one department may leave the next invoice exactly as it was. Ask the person who pays it to identify the line that would actually change.

## Two teams and the work they kept buying

Buildo’s CTO, Gabriele Petronella, reports that the consultancy replaced a service for which it had been paying {{ number 125 }} dollars a month. Its subscription register already lived in Notion. Revolut Business could issue virtual cards and impose hard limits. A small service connected the two and put sensitive card details in the company’s existing password manager. Petronella estimates five to six hours for implementation with Claude Code. He also describes the design work he did himself and the integration tests his team could run after changes. The former fee is public. The cost of maintaining the replacement over a year is unknown. Buildo sells custom software development. [Petronella’s firsthand account](https://www.buildo.com/blog-posts/vibe-engineering-our-way-out-of-a-saas)

At Flex, the feature worth owning was how supervisors graded support tickets. According to Superblocks, a support employee built an app around Flex’s own scoring rules and its existing Snowflake data. The app records reviews and changes and runs inside the company’s AWS account. Superblocks says the team retired a paid tier. The account comes from the company that supplied the replacement platform, and it does not disclose the size of the retired fee. Flex’s staff gained control of the review process while continuing to depend on commercial infrastructure. [Superblocks’ Flex customer case](https://www.superblocks.com/customers/flex)

Both examples suggest a practical question for a small team. Which part of a subscription expresses a rule unique to your business? A manager might know exactly what should happen when a card exceeds its budget or when two reviewers disagree about a ticket. Ask that person to supply a real example and the expected outcome. Keep the services that already handle the underlying transaction or data reliably unless there is a specific reason to replace them too.

## What frequent users trust enough to act on

For the study we matched two answers in Stack Overflow’s public survey records. One described how often a respondent used coding assistants or agents at work. The other asked about trust in AI output across their workflow. Among {{ number 8294 }} daily users who answered both questions, {{ number 3926 }} ({{ number 47.3 }}%) chose “I trust it when I can easily verify the output”. Another {{ number 806 }} ({{ number 9.7 }}%) chose the answer extending trust to important work decisions. Each person could select one trust response, and the other choices remain in the denominator. The survey responses are from volunteers. They do not tell us whether anyone inspected a particular change or what caused their level of trust. [Stack Overflow AI questions](https://survey.stackoverflow.co/2026/ai/data) · [Public data and schema used in our analysis](https://github.com/StackExchange/Survey/tree/9dd5c163b7ec09ce5503f711c37a99dbd80ff3c7/packages/archive/2026)

What would make an answer easy to verify in your business? Suppose the new support app calculates an average ticket score. Give it last month’s reviewed tickets and the scores the supervisors agreed on. Include a reopened ticket and one that two people reviewed. If the new total differs, a supervisor should be able to trace the difference to a particular record. That gives the team a way to judge the app when the person who prompted it is away.

## What happens after the first version works?

One small observational study followed eight people building tools for needs they had chosen themselves. Every participant reached a working version in under four hours. When they tried the usage scenarios they had devised, they wanted changes in {{ number 20 }} of {{ number 28 }} scenarios. Six volunteers went on to use their tool during a follow-up week. Three of those six said they would definitely keep using it. This November preprint describes personal projects, with a short follow-up and a small sample. Its value for a business owner is the order of events. People learned what to change by putting a working version through their own routines. [Jiang and colleagues’ observed sessions and follow-up](https://arxiv.org/html/2611.31217v1)

A second owner is worth testing as well. In a controlled Java study, new maintainers extended someone else’s code without AI. Across {{ number 72 }} valid timings, median completion time was {{ number 136 }} minutes for code written with AI assistance and {{ number 173 }} minutes for manually written code. The difference was statistically inconclusive. One maintenance task cannot settle the long-term cost of either approach. It does offer a better rehearsal than asking the original builder whether the code seems maintainable. Give a colleague a changed scoring rule and see whether they can make the change, test it and explain the result. [Borg and colleagues’ handoff experiment, section 4.2.1](https://doi.org/10.1007/s10664-026-10889-1)

## What would count as a successful replacement in 2027?

At renewal, put the old invoice beside the cost of building and running the new tool. Include migration, hosting, the builder’s time and the hours someone spends resolving support requests. Count an eliminated seat or a lower tier when it appears on the bill. Keep time saved on the underlying task as a separate result. A team might willingly spend more for a fairer way to review tickets. It should be able to say that was the reason.

Then return to the app after three months. Can someone other than its creator still complete the job? Who handled the last change to the workflow? For a tool used monthly, the most revealing evidence may be a colleague’s last completed review and the time it took to resolve an exception. If the job vanished or staff went back to the old system, that belongs in the record too.

Our expectation for 2027 is that more teams will try building a first version. The harder prediction concerns how many will still use the replacement after renewal. Tracking actual cancellations alongside continued use would make that forecast more credible. Tracking new hosting spend separately matters to us in particular. ohmyho.st sells hosting, and some teams will be able to run their new tool on capacity they already pay for. This study used public evidence and no customer telemetry. The survey cross-tabulation is our own, based on Stack Exchange’s public data. [Survey database license](https://opendatacommons.org/licenses/odbl/1-0/) · [License for its contents](https://opendatacommons.org/licenses/dbcl/1-0/)

Read the [full study and replication method (PDF)](https://ohmyho.st/research/vibe-coding-study-2027.pdf).

<!-- publish-at: 2026-12-23T17:15:00Z -->
Read the accompanying Medium commentary, [What survives the first working version of a vibe-coded app?](https://medium.com/p/383e2acdd3b4).
<!-- end-publish-at -->
