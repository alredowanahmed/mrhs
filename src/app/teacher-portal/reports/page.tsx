'use client';

import React, { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import { useTeacherPortal } from '@/components/erp/TeacherPortalContext';
import { PageHeader, SectionCard, SimpleBarChart, StatCard } from '@/components/erp/ui/ErpPrimitives';
import { erpCard, erpSelect } from '@/components/erp/ui/erp-styles';

export default function TeacherReportsPage() {
  const {
    sessions,
    classes,
    selectedSessionId,
    setSelectedSessionId,
    selectedClassId,
    setSelectedClassId,
    classEnrollments,
    attendanceRecords,
    accessibleExams,
    summaries,
  } = useTeacherPortal();

  const attStats = useMemo(() => {
    const present = attendanceRecords.filter((r) => r.status === 'present').length;
    const absent = attendanceRecords.filter((r) => r.status === 'absent').length;
    const late = attendanceRecords.filter((r) => r.status === 'late').length;
    const excused = attendanceRecords.filter((r) => r.status === 'excused').length;
    const total = attendanceRecords.length;
    const pct = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    return { present, absent, late, excused, total, pct };
  }, [attendanceRecords]);

  const classExamSummaries = useMemo(() => {
    const classExamIds = new Set(
      accessibleExams.filter((e) => e.class_id === selectedClassId).map((e) => e.id)
    );
    return summaries.filter((s) => classExamIds.has(s.exam_id));
  }, [accessibleExams, summaries, selectedClassId]);

  const passPct = useMemo(() => {
    if (classExamSummaries.length === 0) return 0;
    const passed = classExamSummaries.filter((s) => s.result_status === 'pass').length;
    return Math.round((passed / classExamSummaries.length) * 100);
  }, [classExamSummaries]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="শ্রেণি একাডেমিক ও উপস্থিতি রিপোর্ট"
        description="নির্বাচিত শ্রেণির উপস্থিতি হার, পরীক্ষার পাসের হার এবং পরিসংখ্যান বিশ্লেষণ"
      />

      <div className={`${erpCard} p-4 flex flex-wrap items-center gap-3`}>
        <select
          value={selectedSessionId}
          onChange={(e) => setSelectedSessionId(e.target.value)}
          className={erpSelect}
        >
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              সেশন: {s.name}
            </option>
          ))}
        </select>

        <select
          value={selectedClassId}
          onChange={(e) => setSelectedClassId(e.target.value)}
          className={erpSelect}
        >
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name_bn}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="নিবন্ধিত শিক্ষার্থী"
          value={classEnrollments.length}
          icon={BarChart3}
          tone="green"
        />
        <StatCard
          label="মোট উপস্থিতি রেকর্ড"
          value={attStats.total}
          sublabel={`গড় উপস্থিতি ${attStats.pct}%`}
        />
        <StatCard label="নির্ধারিত পরীক্ষা" value={accessibleExams.length} />
        <StatCard
          label="পরীক্ষায় পাসের হার"
          value={`${passPct}%`}
          sublabel={`${classExamSummaries.length}টি মূল্যায়িত ফলাফল`}
          tone="green"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard title="উপস্থিতি বিভাজন" subtitle="সংরক্ষিত হাজিরা রেকর্ডের তুলনা">
          <SimpleBarChart
            data={[
              { label: 'উপস্থিত (Present)', value: attStats.present },
              { label: 'অনুপস্থিত (Absent)', value: attStats.absent },
              { label: 'বিলম্ব (Late)', value: attStats.late },
              { label: 'ছুটি (Excused)', value: attStats.excused },
            ]}
          />
        </SectionCard>

        <SectionCard title="গ্রেড বিতরণ" subtitle="নির্বাচিত শ্রেণির পরীক্ষার গ্রেড সংখ্যা">
          <SimpleBarChart
            data={['A+', 'A', 'A-', 'B', 'C', 'D', 'F'].map((grade) => ({
              label: `গ্রেড ${grade}`,
              value: classExamSummaries.filter((s) => s.grade_letter === grade).length,
            }))}
          />
        </SectionCard>
      </div>
    </div>
  );
}
