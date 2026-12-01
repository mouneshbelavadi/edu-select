import { StudentToolsNav } from '@/components/features/StudentToolsNav';
import Calculator from './Calculator';
export const metadata = { title: 'College cost and EMI calculator | EduSelect', description: 'Calculate an INR study budget and estimated loan repayment using your own costs.' };
export default function CostPage() {
  return <section className="student-tools mx-auto max-w-screen-2xl px-4 py-10 sm:px-8"><StudentToolsNav /><h1 className="text-3xl font-bold">Plan the full cost of studying</h1><p className="mb-8 mt-4 text-slate-700">Include living costs as well as tuition. No college fee estimates are prefilled.</p><Calculator /></section>;
}
