import { WorkGallery } from "@/components/work-gallery";
import { Reveal } from "@/components/reveal";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata("Projects", "Technical case studies in aviation technology, engineering QA, telecommunications SaaS and geospatial ERP.", "/work/");

export default function WorkPage() {
  return (
    <main id="main" className="work-section work-page">
      <div className="shell">
        <div className="section-heading work-heading">
          <div><p className="eyebrow"><span className="signal" /> Portfolio</p><h1>Projects</h1></div>
          <p>Software case studies across aviation, engineering and enterprise operations.</p>
        </div>
        <WorkGallery />
      </div>
      <Reveal />
    </main>
  );
}
