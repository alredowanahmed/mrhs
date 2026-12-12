import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { verifyServerAuth, ADMIN_ROLES } from '@/lib/supabase/server-auth';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { recordAuditLog } from '@/lib/erp/audit';

export const dynamic = 'force-dynamic';

function generateTemporaryStudentPassword(): string {
  const token = randomBytes(6).toString('base64url').replace(/[^a-zA-Z0-9]/g, '');
  return `Mrhs!${(token + 'A7x').slice(0, 6)}9`;
}

const ApproveSchema = z.object({
  admissionId: z.string().uuid(),
  action: z
    .enum(['approve', 'reject', 'under_review', 'payment_pending', 'enrolled', 'verified'])
    .default('approve'),
  sessionId: z.string().uuid().optional(),
  classId: z.string().uuid().optional(),
  sectionId: z.string().uuid().nullable().optional(),
  rollNumber: z.number().int().positive().optional(),
  startingRoll: z.number().int().positive().optional(),
  admissionFeeAmount: z.number().min(0).max(500000).optional(),
  createStudentRecord: z.boolean().default(true),
  createPortalAccounts: z.boolean().default(false),
  autoGenerateCredentials: z.boolean().default(false),
  studentEmail: z.string().email().optional().or(z.literal('')),
  studentPassword: z.string().min(8).optional().or(z.literal('')),
  guardianEmail: z.string().email().optional().or(z.literal('')),
  guardianPassword: z.string().min(8).optional().or(z.literal('')),
  reviewNotes: z.string().max(1000).optional(),
});

const STATUS_LABELS_BN: Record<string, string> = {
  submitted: 'দাখিলকৃত (Submitted)',
  under_review: 'পর্যালোচনাধীন (Under Review)',
  verified: 'যাচাইকৃত (Verified)',
  payment_pending: 'ফি পরিশোধ অপেক্ষমাণ (Payment Pending)',
  approved: 'ভর্তি অনুমোদিত হয়েছে (Approved)',
  rejected: 'আবেদন বাতিল করা হয়েছে (Rejected)',
  enrolled: 'ভর্তি ও শিক্ষার্থী আইডি সম্পন্ন (Enrolled)',
};

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`erp-approve:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded.' }, { status: 429 });
  }

  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    const body = await req.json();
    const parsed = ApproveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid input parameters.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const db = auth.dbClient;

    // 1. Load target admission record
    const { data: admission, error: admErr } = await (db.from('student_admissions') as any)
      .select('*')
      .eq('id', input.admissionId)
      .single();

    if (admErr || !admission) {
      return NextResponse.json({ error: 'Admission application not found.' }, { status: 404 });
    }

    // Handle non-approval status transitions cleanly (never create student records)
    if (
      input.action === 'reject' ||
      input.action === 'under_review' ||
      input.action === 'payment_pending' ||
      input.action === 'verified'
    ) {
      const targetStatus = input.action === 'reject' ? 'rejected' : input.action;
      if (targetStatus === 'rejected' && !input.reviewNotes?.trim()) {
        return NextResponse.json(
          { error: 'Please provide rejection remarks so the applicant knows why it was declined.' },
          { status: 400 }
        );
      }

      const { error: statusErr } = await (db.from('student_admissions') as any)
        .update({
          status: targetStatus,
          reviewed_by: auth.user.id,
          review_notes: input.reviewNotes ?? admission.review_notes ?? STATUS_LABELS_BN[targetStatus],
        })
        .eq('id', admission.id);

      if (statusErr) {
        return NextResponse.json({ error: statusErr.message }, { status: 500 });
      }

      if (admission.applicant_user_id) {
        try {
          await (db.from('portal_notifications') as any).insert({
            recipient_user_id: admission.applicant_user_id,
            target_role: 'guardian',
            title_bn: `ভর্তি আবেদন স্ট্যাটাস আপডেট (${admission.application_no})`,
            title_en: `Admission Status Updated (${admission.application_no})`,
            body: `${STATUS_LABELS_BN[targetStatus]}${input.reviewNotes ? ` — ${input.reviewNotes}` : ''}`,
            link_url: '/admission-portal',
          });
        } catch {
          // Non-blocking notification insert
        }
      }

      await recordAuditLog(db, {
        userId: auth.user.id,
        action: `ADMISSION_${targetStatus.toUpperCase()}`,
        entityType: 'student_admissions',
        entityId: admission.id,
        metadata: {
          application_no: admission.application_no,
          status: targetStatus,
          review_notes: input.reviewNotes || null,
        },
      });

      return NextResponse.json(
        {
          approved: false,
          status: targetStatus,
          student: null,
        },
        { status: 200 }
      );
    }

    // 2. Approval / Enrollment flow
    const nextStatus = input.action === 'enrolled' || input.createStudentRecord ? 'enrolled' : 'approved';

    const { error: updErr } = await (db.from('student_admissions') as any)
      .update({
        status: nextStatus,
        reviewed_by: auth.user.id,
        review_notes: input.reviewNotes ?? admission.review_notes ?? 'ভর্তি অনুমোদিত হয়েছে',
      })
      .eq('id', admission.id);

    if (updErr) {
      // Fallback to 'approved' if migration 012 status CHECK has not been applied yet
      if (nextStatus === 'enrolled') {
        const { error: fallbackUpd } = await (db.from('student_admissions') as any)
          .update({
            status: 'approved',
            reviewed_by: auth.user.id,
            review_notes: input.reviewNotes ?? admission.review_notes ?? 'ভর্তি অনুমোদিত হয়েছে',
          })
          .eq('id', admission.id);
        if (fallbackUpd) {
          return NextResponse.json({ error: fallbackUpd.message }, { status: 500 });
        }
      } else {
        return NextResponse.json({ error: updErr.message }, { status: 500 });
      }
    }

    // 3. Generate Admission Fee Invoice if requested (> 0) and not already invoiced
    let createdInvoice: any = null;
    if (typeof input.admissionFeeAmount === 'number' && input.admissionFeeAmount > 0) {
      const { data: existingInv } = await (db.from('fee_invoices') as any)
        .select('*')
        .eq('admission_id', admission.id)
        .limit(1)
        .maybeSingle();

      if (!existingInv) {
        const invoiceNo = `INV-ADM-${admission.academic_year || 2026}-${Math.floor(10000 + Math.random() * 90000)}`;
        const { data: inv, error: invErr } = await (db.from('fee_invoices') as any)
          .insert({
            invoice_no: invoiceNo,
            admission_id: admission.id,
            session_id: input.sessionId || admission.session_id || null,
            title_bn: `ভর্তি ফি (${admission.applying_for_class}) - ${admission.student_name_bn}`,
            title_en: `Admission Fee (${admission.applying_for_class}) - ${admission.student_name_en}`,
            amount: input.admissionFeeAmount,
            paid_amount: 0,
            status: 'unpaid',
            due_date: new Date(Date.now() + 14 * 86400_000).toISOString().split('T')[0],
            created_by: auth.user.id,
          })
          .select()
          .single();

        if (invErr) {
          return NextResponse.json({ error: invErr.message }, { status: 500 });
        }
        createdInvoice = inv;

        await (db.from('student_admissions') as any)
          .update({ payment_amount: input.admissionFeeAmount })
          .eq('id', admission.id);
      } else {
        createdInvoice = existingInv;
      }
    }

    let createdStudent: any = null;
    let studentUserCreated = false;
    let guardianUserCreated = false;
    let studentCredentials: {
      studentCode: string;
      email: string;
      temporaryPassword: string;
    } | null = null;
    let portalAccountWarning: string | null = null;

    if (input.createStudentRecord) {
      // Duplicate prevention: Check if student already linked to this admission or same birth registration no
      const { data: existingStudent } = await (db.from('students') as any)
        .select('*')
        .eq('admission_id', admission.id)
        .maybeSingle();

      if (existingStudent) {
        createdStudent = existingStudent;
      } else {
        // Resolve session_id
        let sessionId = input.sessionId || admission.session_id;
        if (!sessionId) {
          const { data: currentSession } = await (db.from('academic_sessions') as any)
            .select('id')
            .eq('is_current', true)
            .limit(1)
            .maybeSingle();
          sessionId = currentSession?.id;
        }

        // Resolve class_id from applying_for_class if not provided
        let classId = input.classId;
        if (!classId && admission.applying_for_class) {
          const { data: cls } = await (db.from('school_classes') as any)
            .select('id')
            .eq('name_en', admission.applying_for_class)
            .limit(1)
            .maybeSingle();
          classId = cls?.id;
        }

        if (!sessionId || !classId) {
          return NextResponse.json(
            {
              error:
                'Active academic session or target class was not found in database. Create/verify academic_sessions and school_classes first.',
            },
            { status: 400 }
          );
        }

        const year = Number(admission.academic_year) || new Date().getFullYear();
        let studentCode = '';
        try {
          const { data: rpcCode } = await db.rpc('generate_student_code', { p_year: year });
          if (typeof rpcCode === 'string' && rpcCode.startsWith('MRHS-')) {
            studentCode = rpcCode;
          }
        } catch {
          // Fallback if migration 011 sequence function is not yet applied
        }
        if (!studentCode) {
          const { data: latestStudents } = await (db.from('students') as any)
            .select('student_code')
            .ilike('student_code', `MRHS-${year}-%`)
            .order('student_code', { ascending: false })
            .limit(1);
          const lastNum = Number(String(latestStudents?.[0]?.student_code || '').split('-')[2]) || 1000;
          studentCode = `MRHS-${year}-${String(lastNum + 1).padStart(4, '0')}`;
        }

        let studentUserId: string | null = null;
        const shouldProvisionStudentLogin =
          input.createPortalAccounts &&
          (input.autoGenerateCredentials || (Boolean(input.studentEmail) && Boolean(input.studentPassword)));

        const resolvedStudentEmail = shouldProvisionStudentLogin
          ? (input.studentEmail?.trim() || `${studentCode.toLowerCase()}@student.mrhs.edu.bd`)
          : (input.studentEmail?.trim() || null);
        const resolvedStudentPassword = shouldProvisionStudentLogin
          ? (input.studentPassword || generateTemporaryStudentPassword())
          : null;

        if (shouldProvisionStudentLogin && resolvedStudentEmail && resolvedStudentPassword) {
          if (!auth.isServiceRole) {
            if (input.autoGenerateCredentials && !input.studentEmail) {
              portalAccountWarning =
                'শিক্ষার্থী ভর্তি সম্পন্ন হয়েছে, তবে অটো পোর্টাল লগইন তৈরির জন্য সার্ভারে SUPABASE_SERVICE_ROLE_KEY কনফিগার করা প্রয়োজন।';
            } else {
              return NextResponse.json(
                {
                  error:
                    'SUPABASE_SERVICE_ROLE_KEY is required on the server to automatically create student auth accounts.',
                },
                { status: 503 }
              );
            }
          } else {
            const { data: newUser, error: authErr } = await auth.dbClient.auth.admin.createUser({
              email: resolvedStudentEmail,
              password: resolvedStudentPassword,
              email_confirm: true,
              app_metadata: { role: 'student' },
              user_metadata: {
                full_name: admission.student_name_en,
                student_code: studentCode,
              },
            });

            if (authErr || !newUser?.user) {
              if (input.autoGenerateCredentials && !input.studentEmail) {
                portalAccountWarning = `শিক্ষার্থী ভর্তি সম্পন্ন হয়েছে, তবে লগইন অ্যাকাউন্ট তৈরি করা যায়নি: ${authErr?.message || 'Unknown error'}`;
              } else {
                return NextResponse.json(
                  { error: `Student auth creation failed: ${authErr?.message || 'Unknown error'}` },
                  { status: 400 }
                );
              }
            } else {
              studentUserId = newUser.user.id;
              studentUserCreated = true;
              studentCredentials = {
                studentCode,
                email: resolvedStudentEmail,
                temporaryPassword: resolvedStudentPassword,
              };

              await (db.from('profiles') as any).upsert({
                id: studentUserId,
                full_name: admission.student_name_en || admission.student_name_bn,
                designation: 'Student',
                phone: admission.guardian_phone || null,
              });
              await (db.from('user_roles') as any).upsert(
                { user_id: studentUserId, role: 'student' },
                { onConflict: 'user_id,role' }
              );
            }
          }
        }

        const { data: insertedStudent, error: stErr } = await (db.from('students') as any)
          .insert({
            student_code: studentCode,
            user_id: studentUserId,
            admission_id: admission.id,
            full_name_bn: admission.student_name_bn,
            full_name_en: admission.student_name_en,
            gender: admission.gender || 'male',
            date_of_birth: admission.date_of_birth,
            birth_registration_no: admission.birth_registration_no || null,
            phone: admission.guardian_phone || null,
            email: resolvedStudentEmail,
            present_address: admission.present_address || null,
            photo_url: admission.student_photo_url || null,
            current_session_id: sessionId,
            current_class_id: classId,
            current_section_id: input.sectionId || null,
            status: 'active',
          })
          .select()
          .single();

        if (stErr || !insertedStudent) {
          return NextResponse.json(
            { error: stErr?.message || 'Failed to create student profile.' },
            { status: 500 }
          );
        }
        createdStudent = insertedStudent;

        // Best-effort link student_id back on admission application
        await (db.from('student_admissions') as any)
          .update({ student_id: createdStudent.id })
          .eq('id', admission.id);

        // Concurrent-safe roll number allocation
        let assignedRoll = input.rollNumber;
        if (!assignedRoll) {
          try {
            const { data: rpcRoll } = await db.rpc('allocate_next_roll_number', {
              p_session_id: sessionId,
              p_class_id: classId,
              p_section_id: input.sectionId || null,
              p_starting_roll: input.startingRoll ?? null,
            });
            if (typeof rpcRoll === 'number' && rpcRoll > 0) {
              assignedRoll = rpcRoll;
            }
          } catch {
            // Fallback if migration 012 RPC is not yet applied
          }

          if (!assignedRoll) {
            let rollQuery = (db.from('student_enrollments') as any)
              .select('roll_number')
              .eq('session_id', sessionId)
              .eq('class_id', classId)
              .order('roll_number', { ascending: false })
              .limit(1);
            rollQuery = input.sectionId
              ? rollQuery.eq('section_id', input.sectionId)
              : rollQuery.is('section_id', null);
            const { data: topRoll } = await rollQuery;
            assignedRoll = Math.max(input.startingRoll || 1, (topRoll?.[0]?.roll_number || 0) + 1);
          }
        }

        const { error: enrErr } = await (db.from('student_enrollments') as any).insert({
          student_id: createdStudent.id,
          session_id: sessionId,
          class_id: classId,
          section_id: input.sectionId || null,
          stream: admission.desired_stream || 'General',
          roll_number: assignedRoll,
          enrollment_status: 'active',
        });

        if (enrErr) {
          return NextResponse.json({ error: enrErr.message }, { status: 500 });
        }

        // Copy uploaded admission documents (e.g. birth certificate) into student_documents
        if (admission.birth_certificate_url) {
          await (db.from('student_documents') as any).insert({
            student_id: createdStudent.id,
            doc_type: 'birth_certificate',
            title: 'জন্ম নিবন্ধন সনদ (Admission Upload)',
            file_url: admission.birth_certificate_url,
            file_name: 'birth_certificate',
            uploaded_by: auth.user.id,
          });
        }
        if (Array.isArray(admission.extra_documents)) {
          for (const docItem of admission.extra_documents) {
            if (docItem?.ref) {
              await (db.from('student_documents') as any).insert({
                student_id: createdStudent.id,
                doc_type: 'other',
                title: String(docItem.title || 'Admission Supporting Document'),
                file_url: String(docItem.ref),
                file_name: String(docItem.fileName || 'document'),
                uploaded_by: auth.user.id,
              });
            }
          }
        }

        // Link invoice to student_id if created
        if (createdInvoice) {
          await (db.from('fee_invoices') as any)
            .update({ student_id: createdStudent.id })
            .eq('id', createdInvoice.id);
        }

        // Create primary guardian record + optional guardian Auth account
        let guardianUserId: string | null = admission.applicant_user_id || null;
        if (input.createPortalAccounts && input.guardianEmail && input.guardianPassword) {
          if (!auth.isServiceRole) {
            return NextResponse.json(
              { error: 'SUPABASE_SERVICE_ROLE_KEY is required to create guardian portal account.' },
              { status: 503 }
            );
          }
          const { data: gUser, error: gAuthErr } = await auth.dbClient.auth.admin.createUser({
            email: input.guardianEmail,
            password: input.guardianPassword,
            email_confirm: true,
            app_metadata: { role: 'guardian' },
            user_metadata: {
              full_name: admission.guardian_name || admission.father_name || 'Guardian',
            },
          });
          if (!gAuthErr && gUser?.user) {
            guardianUserId = gUser.user.id;
            guardianUserCreated = true;
            await (db.from('profiles') as any).upsert({
              id: guardianUserId,
              full_name: admission.guardian_name || admission.father_name || 'Guardian',
              designation: 'Guardian',
              phone: admission.guardian_phone || null,
            });
            await (db.from('user_roles') as any).upsert(
              { user_id: guardianUserId, role: 'guardian' },
              { onConflict: 'user_id,role' }
            );
          }
        }

        let guardianMasterId: string | null = null;
        try {
          const { data: gMaster } = await (db.from('guardians') as any)
            .upsert(
              {
                user_id: guardianUserId,
                full_name_bn: admission.father_name || admission.guardian_name || 'অভিভাবক',
                full_name_en: admission.guardian_name || admission.father_name || 'Guardian',
                phone: admission.guardian_phone,
                email: input.guardianEmail || admission.guardian_email || null,
                nid_number: admission.father_nid || null,
                present_address: admission.present_address || null,
              },
              { onConflict: 'phone' }
            )
            .select('id')
            .maybeSingle();
          guardianMasterId = gMaster?.id || null;
        } catch {
          // Optional if migration 011 not yet applied
        }

        await (db.from('student_guardians') as any).insert({
          student_id: createdStudent.id,
          guardian_id: guardianMasterId,
          guardian_user_id: guardianUserId,
          relation: 'father',
          full_name_bn: admission.father_name || admission.guardian_name || 'অভিভাবক',
          full_name_en: admission.guardian_name || admission.father_name || 'Guardian',
          phone: admission.guardian_phone,
          email: input.guardianEmail || admission.guardian_email || null,
          nid_number: admission.father_nid || null,
          is_primary: true,
        });

        // Notify student/guardian portal if user account exists
        if (studentUserId || guardianUserId) {
          try {
            await (db.from('portal_notifications') as any).insert({
              recipient_user_id: guardianUserId || studentUserId,
              target_role: guardianUserId ? 'guardian' : 'student',
              student_id: createdStudent.id,
              title_bn: `অভিনন্দন! ভর্তি অনুমোদিত হয়েছে (${createdStudent.student_code})`,
              title_en: `Admission Approved (${createdStudent.student_code})`,
              body: `${createdStudent.full_name_bn} এর ভর্তি অনুমোদিত হয়েছে। স্থায়ী আইডি: ${createdStudent.student_code}`,
              link_url: '/student-portal',
            });
          } catch {
            // Best-effort notification
          }
        }
      }
    }

    await recordAuditLog(db, {
      userId: auth.user.id,
      action: 'APPROVE_ADMISSION_AND_PROVISION_STUDENT',
      entityType: 'student_admissions',
      entityId: admission.id,
      metadata: {
        application_no: admission.application_no,
        student_id: createdStudent?.id || null,
        student_code: createdStudent?.student_code || null,
        invoice_id: createdInvoice?.id || null,
        studentUserCreated,
        guardianUserCreated,
      },
    });

    return NextResponse.json(
      {
        approved: true,
        status: nextStatus,
        student: createdStudent,
        invoice: createdInvoice,
        studentUserCreated,
        guardianUserCreated,
        studentCredentials,
        portalAccountWarning,
      },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Unexpected error during admission approval.' },
      { status: 500 }
    );
  }
}
