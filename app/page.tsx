import { SiteHeader } from '@/components/site-header'
import { IntroSection } from '@/components/intro-section'
import { RequestForm } from '@/components/request-form'
import { CopyrightLine } from '@/components/copyright-line'

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-col gap-8 pb-16 print:pb-0">
        <IntroSection />
        <div id="request" className="mx-auto w-full scroll-mt-4 max-w-5xl px-4 print:max-w-none print:px-0">
          <RequestForm />
        </div>
      </main>
      <footer className="flex flex-col items-center gap-1.5 border-t px-4 py-6 text-center text-sm text-muted-foreground print:hidden">
        <p>منصة غرسة لقسم التشجير والحدائق لدائرة الشؤون الفنية</p>
        <CopyrightLine className="font-medium text-foreground/80" />
      </footer>
    </>
  )
}
