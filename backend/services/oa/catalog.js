const leetcode = "https://leetcode.com/problems/";
const india = "https://www.indiabix.com/";
const sql = "https://sqlbolt.com/lesson/";
const rows = [
  ["two-sum","Two Sum",leetcode+"two-sum/","coding","easy",15,"arrays|hash map","Store complements to find a pair in one pass."],
  ["subarray-sum","Subarray Sum Equals K",leetcode+"subarray-sum-equals-k/","coding","medium",30,"prefix sums|hash map","Count earlier prefix totals to find contiguous ranges with a target sum, even with negatives."],
  ["pivot","Find Pivot Index",leetcode+"find-pivot-index/","coding","easy",15,"prefix sums|arrays","Compare totals to the left and right of each index."],
  ["valid-parentheses","Valid Parentheses",leetcode+"valid-parentheses/","coding","easy",15,"stack|strings","Track unmatched opening brackets and enforce nesting order."],
  ["daily-temperatures","Daily Temperatures",leetcode+"daily-temperatures/","coding","medium",25,"stack|arrays","Use a monotonic stack to locate the next warmer day."],
  ["binary-search","Binary Search",leetcode+"binary-search/","coding","easy",15,"binary search|arrays","Maintain search bounds in a sorted array."],
  ["rotated-search","Search in Rotated Sorted Array",leetcode+"search-in-rotated-sorted-array/","coding","medium",30,"binary search|arrays","Identify the sorted half before discarding part of the search space."],
  ["longest-substring","Longest Substring Without Repeating Characters",leetcode+"longest-substring-without-repeating-characters/","coding","medium",25,"sliding window|hash map","Adjust a moving window to remove duplicate characters."],
  ["merge-intervals","Merge Intervals",leetcode+"merge-intervals/","coding","medium",25,"sorting|intervals","Sort ranges and merge overlaps into a single span."],
  ["number-islands","Number of Islands",leetcode+"number-of-islands/","coding","medium",30,"graphs|dfs|bfs","Traverse connected land cells and count components in a grid."],
  ["tree-level","Binary Tree Level Order Traversal",leetcode+"binary-tree-level-order-traversal/","coding","medium",25,"trees|bfs","Use a queue to visit binary tree nodes one depth at a time."],
  ["climbing-stairs","Climbing Stairs",leetcode+"climbing-stairs/","coding","easy",15,"dynamic programming","Define a recurrence for the number of ways to reach each step."],
  ["coin-change","Coin Change",leetcode+"coin-change/","coding","medium",30,"dynamic programming","Find the minimum coins for a target by reusing smaller results."],
  ["percentage","Percentage",india+"aptitude/percentage/","aptitude","easy",15,"percentages|arithmetic","Practice converting proportions and reasoning about percentage changes."],
  ["profit-loss","Profit and Loss",india+"aptitude/profit-and-loss/","aptitude","easy",15,"percentages|profit and loss","Calculate markups, purchase prices and profit margins."],
  ["time-work","Time and Work",india+"aptitude/time-and-work/","aptitude","medium",20,"work rates|arithmetic","Convert completion times to rates and combine workers or machines."],
  ["speed-distance","Time and Distance",india+"aptitude/time-and-distance/","aptitude","medium",20,"speed|distance","Solve travel-time questions and convert speed units."],
  ["ratio","Ratio and Proportion",india+"aptitude/ratio-and-proportion/","aptitude","easy",15,"ratios|arithmetic","Scale quantities and divide a total in a given proportion."],
  ["probability","Probability",india+"aptitude/probability/","aptitude","medium",20,"probability|counting","Compute favorable and possible outcomes for draws and dice rolls."],
  ["number-series","Number Series",india+"logical-reasoning/number-series/","aptitude","easy",15,"patterns|logic","Identify numerical patterns and predict the missing term."],
  ["blood-relations","Blood Relation Test",india+"verbal-reasoning/blood-relation-test/","aptitude","easy",15,"logic|deduction","Translate family relationship clues into a consistent chain."],
  ["sql-select","SQL SELECT queries",sql+"select_queries_introduction","fundamentals","easy",10,"sql|databases","Select specific columns from a single table."],
  ["sql-joins","SQL JOINs",sql+"select_queries_with_joins","fundamentals","medium",20,"sql|joins|databases","Combine records across tables using matching keys."],
  ["sql-aggregates","SQL aggregate queries",sql+"select_queries_with_aggregates","fundamentals","medium",20,"sql|aggregation|databases","Group rows and compute counts, sums and averages."],
  ["os","Operating Systems",india+"computer-science/operating-systems-concepts/","fundamentals","easy",15,"operating systems|processes","Test concepts such as processes, memory and scheduling."],
  ["networks","Networking Basics",india+"networking/networking-basics/","fundamentals","easy",15,"networking|protocols","Practice recognizing network devices, addressing and protocol roles."],
  ["oop","OOP Concepts",india+"cpp-programming/oops-concepts/","fundamentals","easy",15,"oop|c++","Check understanding of classes, inheritance and polymorphism."],
];
export const catalog = rows.map(([id,title,url,section,difficulty,minutes,tags,summary]) => ({
  id, title, url, section, difficulty, minutes, tags: tags.split("|"), summary,
}));
export const resourcesById = new Map(catalog.map(resource => [resource.id, resource]));
