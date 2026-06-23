import React from "react";

/**
 * VideoPickerField Component
 *
 * Video uploader with preview.
 *
 * @component
 */
export default function VideoPickerField({

    label = "",

    videos = [],

    setVideos,

    multiple = true,

}) {

    function handleChange(event) {

        const selectedFiles =
            Array.from(event.target.files);

        const previewData =
            selectedFiles.map((file) => ({
                file,
                preview:
                    URL.createObjectURL(file),
            }));

        setVideos(previewData);
    }

    return (
        <div className="form-video-picker-field">

            {label && (
                <label className="form-tag-label">
                    {label}
                </label>
            )}

            <label className="form-file-picker">

                <input
                    type="file"
                    accept="video/*"
                    multiple={multiple}
                    onChange={handleChange}
                    className="form-file-input"
                />

                <div className="form-file-trigger">
                    Upload Videos
                </div>

            </label>

            <div className="form-preview-grid">

                {videos.map((item) => (

                    <div
                        key={item.preview}
                        className="form-preview-item"
                    >

                        <video
                            src={item.preview}
                            controls
                        />

                    </div>

                ))}

            </div>

        </div>
    );
}

/*
USE CASE EXAMPLE

<VideoPickerField
    label="Videos"
    videos={videos}
    setVideos={setVideos}
/>
*/