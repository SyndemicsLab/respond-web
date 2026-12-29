// function/component imports
import { Button } from "@components/ui/button";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleDown } from "@fortawesome/free-solid-svg-icons";

export function PlotTitle({
    title,
    id,
    onDownload,
}: {
    title: string;
    id?: string;
    onDownload?: () => void;
}) {
    if (!title) {
        return null;
    }

    return (
        <div className="line-plot-title-row">
            <h2 id={id}>{title}</h2>
            {onDownload ? (
                <Button
                    className="plot-download-button"
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label="Download CSV"
                    onClick={onDownload}
                >
                    <FontAwesomeIcon icon={faCircleDown} />
                    Download
                </Button>
            ) : null}
        </div>
    );
}
