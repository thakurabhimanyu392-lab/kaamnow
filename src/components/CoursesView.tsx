import { Check } from 'lucide-react';
import { INITIAL_COURSES } from '../data/seed';
import { formatRupees } from '../lib/matching';
import { computeEnrolledCourses } from '../lib/profileStore';
import type { WorkerProfile } from '../types/kaamnow';

interface CoursesViewProps {
  profile: WorkerProfile;
  enrolledCourseIds: string[];
  onEnroll: (courseId: string, title: string) => void;
}

export function CoursesView({ profile, enrolledCourseIds, onEnroll }: CoursesViewProps) {
  const courses = computeEnrolledCourses(INITIAL_COURSES, enrolledCourseIds);

  return (
    <div className="mx-auto max-w-[1220px] px-4 py-8 sm:px-6">
      <div className="mb-8 border-b border-[#E2E8F0] pb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
          Practical skill workshops
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[#64748B]">
          Short partner-venue workshops that add verified badges directly to your worker profile for higher-paying shifts.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {courses.map((course) => {
          const enrolled = enrolledCourseIds.includes(course.id);
          const alreadyHasBadge = profile.skills.some(
            (s) => s.name.toLowerCase() === course.badgeSkill.toLowerCase() && s.level === 'verified'
          );

          return (
            <article
              key={course.id}
              className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-6"
            >
              <span className="font-mono text-xs font-medium text-[#0F766E]">
                {enrolled ? 'Enrolled' : 'Starts Monday'} · {course.category}
              </span>
              <h2 className="mt-2 text-lg font-bold text-[#0F172A]">{course.title}</h2>
              <p className="mt-1 text-sm text-[#64748B]">{course.schedule}</p>
              <p className="mt-2 text-sm text-[#334155]">{course.outcome}</p>

              {enrolled && (
                <div className="mt-4">
                  <div className="mb-1 flex justify-between font-mono text-xs tabular-nums text-[#64748B]">
                    <span>
                      Day {course.completedDays}/{course.totalDays}
                    </span>
                    <span className="font-semibold text-[#0F766E]">{course.progressPct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded bg-[#E2E8F0]">
                    <div
                      className="h-full bg-[#0F766E]"
                      style={{ width: `${course.progressPct}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="mt-auto pt-5">
                <div className="mb-3 flex items-baseline gap-1.5">
                  <span className="font-mono text-xl font-semibold tabular-nums text-[#0F172A]">
                    {formatRupees(course.price)}
                  </span>
                  <span className="text-xs text-[#64748B]">full course</span>
                </div>

                <button
                  type="button"
                  disabled={enrolled}
                  onClick={() => onEnroll(course.id, course.title)}
                  className={`w-full ${enrolled ? 'btn-secondary text-[#0F766E]' : 'btn-dark'}`}
                >
                  {enrolled ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" /> Seat reserved
                    </>
                  ) : (
                    'Reserve seat'
                  )}
                </button>

                {alreadyHasBadge && (
                  <p className="mt-2 text-center text-xs font-medium text-[#0F766E]">
                    Badge already active on your profile.
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
