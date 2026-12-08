import { Hammer } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import PageHeader from "../components/ui/PageHeader";
import EmptyState from "../components/ui/EmptyState";
import Button from "../components/ui/Button";
import { NAV_ITEMS } from "../lib/navigation";

// Honest placeholder for modules that are on the roadmap but not built yet.
export default function ComingSoonPage() {
  const { pathname } = useLocation();
  const item = NAV_ITEMS.find((i) => pathname.startsWith(i.to));
  const title = item?.label ?? "This page";

  return (
    <>
      <PageHeader title={title} />
      <EmptyState
        icon={Hammer}
        title={`${title} is not built yet`}
        description={item?.phase ? `This module is planned for Phase ${item.phase} of the roadmap. Nothing here is saved or simulated.` : "This module is on the roadmap."}
        action={<Link to="/dashboard"><Button variant="secondary">Back to dashboard</Button></Link>}
      />
    </>
  );
}
