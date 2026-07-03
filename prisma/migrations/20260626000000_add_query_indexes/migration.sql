CREATE INDEX "User_name_idx" ON "User"("name");
CREATE INDEX "Issue_projectId_idx" ON "Issue"("projectId");
CREATE INDEX "Issue_status_idx" ON "Issue"("status");
CREATE INDEX "Issue_priority_idx" ON "Issue"("priority");
CREATE INDEX "Issue_updatedAt_idx" ON "Issue"("updatedAt");
CREATE INDEX "Issue_projectId_status_idx" ON "Issue"("projectId", "status");
CREATE INDEX "Issue_projectId_priority_idx" ON "Issue"("projectId", "priority");
CREATE INDEX "Activity_issueId_idx" ON "Activity"("issueId");
CREATE INDEX "Activity_timestamp_idx" ON "Activity"("timestamp");
