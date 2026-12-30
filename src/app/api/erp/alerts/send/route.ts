import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ADMIN_ROLES, STAFF_ROLES, verifyServerAuth } from '@/lib/supabase/server-auth';
import {
  queueSchoolAlerts,
  resolveStudentContacts,
  type SmsQueueInsert,
} from '@/lib/erp/alerts';
import { safeErrorMessage } from '@/lib/security/safe-url';

export const dynamic = 'force-dynamic';

const SendAlertSchema = z.discriminatedUnion('eventType', [
  z.object({
    eventType: z.literal('absence'),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    studentIds: z.array(z.string().uuid()).min(1).max(200),
    classLabel: z.string().trim().max(100).optional(),
  }),
  z.object({
    eventType: z.literal('fee_due'),
    invoiceIds: z.array(z.string().uuid()).max(300).optional(),
  }),
  z.object({
    eventType: z.literal('homework'),
    classId: z.string().uuid(),
    classLabel: z.string().trim().max(100).optional(),
    titleBn: z.string().trim().min(2).max(180),
    dueDate: z.string().trim().max(30).optional(),
  }),
  z.object({
    eventType: z.literal('notice'),
    targetRole: z.enum(['all', 'student', 'guardian', 'teacher']).default('all'),
    titleBn: z.string().trim().min(2).max(180),
    messageBn: z.string().trim().min(2).max(900),
  }),
]);

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, STAFF_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json().catch(() => null);
    const parsed = SendAlertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid alert payload.' },
        { status: 400 }
      );
    }

    const db = auth.dbClient;
    const isAdmin = auth.roles.some((r) => ADMIN_ROLES.includes(r));
    const input = parsed.data;
    const items: SmsQueueInsert[] = [];
    let linkUrl = '/student-portal/notices';

    if (input.eventType === 'absence') {
      linkUrl = '/student-portal/attendance';
      const contacts = await resolveStudentContacts(db, input.studentIds);
      for (const studentId of input.studentIds) {
        const contact = contacts.get(studentId);
        if (!contact) continue;
        const msg = `সম্মানিত অভিভাবক, আপনার সন্তান ${contact.nameBn} (${contact.studentCode || ''}) আজ (${input.date}) শ্রেণিকক্ষে অনুপস্থিত ছিলেন। অনুগ্রহ করে যোগাযোগ করুন। — মদনপুর রহমানিয়া উচ্চ বিদ্যালয়`;
        const primaryPhone = contact.phones[0] || null;
        const primaryUser = contact.userIds[0] || null;

        items.push({
          eventType: 'absence',
          channel: primaryPhone ? 'sms_and_inapp' : 'inapp_only',
          recipientPhone: primaryPhone,
          recipientUserId: primaryUser,
          studentId,
          targetRole: 'guardian',
          titleBn: `অনুপস্থিতি অ্যালার্ট — ${contact.nameBn}`,
          messageBn: msg,
          createdBy: auth.user.id,
          metadata: { date: input.date, classLabel: input.classLabel || null },
        });
      }
    } else if (input.eventType === 'fee_due') {
      if (!isAdmin) {
        return NextResponse.json(
          { error: 'শুধুমাত্র অ্যাডমিন বকেয়া ফি রিমাইন্ডার পাঠাতে পারবেন।' },
          { status: 403 }
        );
      }
      linkUrl = '/student-portal/invoices';

      let invQuery = (db.from('fee_invoices') as any)
        .select('id, student_id, invoice_no, title_bn, amount, paid_amount, due_date, status')
        .not('status', 'in', '(paid,cancelled)')
        .limit(200);
      if (input.invoiceIds && input.invoiceIds.length > 0) {
        invQuery = invQuery.in('id', input.invoiceIds);
      }
      const { data: invoices, error: invErr } = await invQuery;
      if (invErr) {
        return NextResponse.json(
          { error: safeErrorMessage(invErr, 'Failed to load unpaid invoices') },
          { status: 500 }
        );
      }

      const studentIds = Array.from(
        new Set<string>((invoices || []).map((i: any) => i.student_id).filter(Boolean))
      );
      const contacts = await resolveStudentContacts(db, studentIds);

      for (const inv of invoices || []) {
        const due = Math.max(0, Number(inv.amount || 0) - Number(inv.paid_amount || 0));
        if (due <= 0) continue;
        const contact = contacts.get(inv.student_id);
        if (!contact) continue;
        const dueLabel = inv.due_date ? ` (শেষ তারিখ: ${String(inv.due_date).slice(0, 10)})` : '';
        items.push({
          eventType: 'fee_due',
          channel: contact.phones[0] ? 'sms_and_inapp' : 'inapp_only',
          recipientPhone: contact.phones[0] || null,
          recipientUserId: contact.userIds[0] || null,
          studentId: inv.student_id,
          targetRole: 'guardian',
          titleBn: `বকেয়া ফি রিমাইন্ডার — ${inv.title_bn}`,
          messageBn: `সম্মানিত অভিভাবক, ${contact.nameBn}-এর "${inv.title_bn}" (${inv.invoice_no}) বাবদ ৳${due.toLocaleString('en-US')} বকেয়া আছে${dueLabel}। পোর্টাল থেকে পরিশোধ করুন। — MRHS`,
          createdBy: auth.user.id,
          metadata: { invoiceId: inv.id, invoiceNo: inv.invoice_no, due },
        });
      }
    } else if (input.eventType === 'homework') {
      linkUrl = '/student-portal/homework';
      const dueLabel = input.dueDate ? ` · জমার তারিখ: ${input.dueDate}` : '';
      items.push({
        eventType: 'homework',
        channel: 'inapp_only',
        targetRole: 'student',
        titleBn: `নতুন বাড়ির কাজ: ${input.titleBn}`,
        messageBn: `${input.classLabel ? `${input.classLabel} — ` : ''}${input.titleBn}${dueLabel}। বিস্তারিত শিক্ষার্থী পোর্টালে দেখুন।`,
        createdBy: auth.user.id,
        metadata: { classId: input.classId, dueDate: input.dueDate || null },
      });
    } else if (input.eventType === 'notice') {
      if (!isAdmin) {
        return NextResponse.json(
          { error: 'শুধুমাত্র অ্যাডমিন সবার জন্য ব্রডকাস্ট নোটিশ পাঠাতে পারবেন।' },
          { status: 403 }
        );
      }
      items.push({
        eventType: 'notice',
        channel: 'sms_and_inapp',
        targetRole: input.targetRole,
        titleBn: input.titleBn,
        messageBn: input.messageBn,
        createdBy: auth.user.id,
      });
    }

    const summary = await queueSchoolAlerts(db, items, {
      alsoInAppNotification: true,
      linkUrl,
    });

    return NextResponse.json({ ok: true, ...summary, total: items.length }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, 'Failed to queue alerts') },
      { status: 500 }
    );
  }
}
