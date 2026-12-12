const test = require("node:test");
const assert = require("node:assert/strict");

const { advanceScheduleDate } = require("../utils/businessHelpers");
const { requireOwner, requirePermission } = require("../middleware/authMiddleware");

test("advanceScheduleDate advances weekly, monthly, quarterly, and yearly dates accurately", () => {
  const base = new Date("2026-01-15T12:00:00.000Z");

  assert.equal(advanceScheduleDate(base, "weekly").toISOString().slice(0, 10), "2026-01-22");
  assert.equal(advanceScheduleDate(base, "monthly").toISOString().slice(0, 10), "2026-02-15");
  assert.equal(advanceScheduleDate(base, "quarterly").toISOString().slice(0, 10), "2026-04-15");
  assert.equal(advanceScheduleDate(base, "yearly").toISOString().slice(0, 10), "2027-01-15");
});

test("RBAC middleware enforces owner and accountant permissions", () => {
  const makeRes = () => {
    const out = { statusCode: 200, body: null };
    return {
      out,
      status(code) {
        out.statusCode = code;
        return this;
      },
      json(payload) {
        out.body = payload;
        return this;
      }
    };
  };

  let nextCalled = false;
  const acctReq = {
    userRole: "accountant",
    userPermissions: { manageTransactions: true, manageBudgets: false }
  };

  const resOwnerBlock = makeRes();
  requireOwner(acctReq, resOwnerBlock, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(resOwnerBlock.out.statusCode, 403);

  const resPermBlock = makeRes();
  requirePermission("manageBudgets")(acctReq, resPermBlock, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(resPermBlock.out.statusCode, 403);

  let permAllowed = false;
  const resPermOk = makeRes();
  requirePermission("manageTransactions")(acctReq, resPermOk, () => {
    permAllowed = true;
  });
  assert.equal(permAllowed, true);
});
