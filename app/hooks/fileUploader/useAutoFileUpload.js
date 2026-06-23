/**
 * useFileUpload - Flexible File Upload Hook for React Router v7
 * 
 * Features:
 * - Auto Upload (ফাইল সিলেক্ট করামাত্র আপলোড)
 * - Manual Upload (ফাইল সিলেক্ট করে পরে Submit করা)
 * - Multiple & Single file support
 * - Large file support (Video, PDF, Image)
 * - Preview generation
 * - Loading state & Error handling
 * - ImagePickerField, VideoPickerField, FilePickerField এর সাথে সরাসরি ব্যবহারযোগ্য
 * 
 * @param {Object} options - Configuration options
 * @param {string} options.fieldName - Form field name (avatar, images, videos, files)
 * @param {('images'|'videos'|'files')} options.folder - Public folder এ সেভ হবে
 * @param {boolean} [options.multiple=false] - Multiple file allow করবে কিনা
 * @param {number} [options.maxFiles=1] - সর্বোচ্চ কয়টা ফাইল
 * @param {number} [options.maxSize=200*1024*1024] - সর্বোচ্চ সাইজ (bytes)
 * @param {boolean} [options.autoUpload=true] - ফাইল সিলেক্ট করার সাথে সাথে আপলোড হবে কিনা
 * @param {function} [options.onUploadComplete] - আপলোড শেষ হলে কল হবে
 * 
 * @returns {Object} Upload related states and functions
 * 
 * @example
 * // Auto Upload Mode (Default)
 * const { files, isUploading, handleFileSelect } = useFileUpload({
 *   fieldName: "avatar",
 *   folder: "images",
 *   multiple: false,
 *   maxSize: 2 * 1024 * 1024
 * });
 * 
 * // Manual Upload Mode
 * const { pendingFiles, submitFiles } = useFileUpload({
 *   fieldName: "videos",
 *   folder: "videos",
 *   multiple: true,
 *   autoUpload: false
 * });
 */

import { useState, useCallback, useEffect } from 'react';
import { useSubmit, useActionData, useNavigation } from 'react-router-dom';

export const useFileUpload = (options) => {
    const {
        fieldName,
        folder,
        multiple = false,
        maxFiles = 1,
        maxSize = 200 * 1024 * 1024, // 200 MB default
        autoUpload = true,
        onUploadComplete,
    } = options;

    // ==================== STATES ====================
    const [files, setFiles] = useState([]);           // Final successfully uploaded files
    const [pendingFiles, setPendingFiles] = useState([]); // Manual mode এর জন্য অপেক্ষমান ফাইল
    const [uploadingFiles, setUploadingFiles] = useState([]); // আপলোড চলাকালীন প্রিভিউ
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState(null);

    const submit = useSubmit();
    const navigation = useNavigation();
    const actionData = useActionData();

    /**
     * File Select Handler
     * @param {FileList} fileList - Input থেকে আসা FileList
     */
    const handleFileSelect = useCallback((fileList) => {
        if (!fileList || fileList.length === 0) return;

        const fileArray = Array.from(fileList);
        // Multiple হলে maxFiles পর্যন্ত নিবে, না হলে শুধু প্রথমটা
        const allowedFiles = multiple ? fileArray.slice(0, maxFiles) : [fileArray[0]];

        // Size validation
        for (const file of allowedFiles) {
            if (file.size > maxSize) {
                alert(`${file.name} is too large!\nMaximum allowed size: ${(maxSize / 1024 / 1024).toFixed(1)} MB`);
                return;
            }
        }

        // Temporary preview তৈরি
        const tempFiles = allowedFiles.map((file) => ({
            id: crypto.randomUUID(),
            file,
            preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
            name: file.name,
            size: file.size,
        }));

        if (autoUpload) {
            // ==================== AUTO UPLOAD ====================
            setIsUploading(true);
            setError(null);
            setUploadingFiles(tempFiles);

            const formData = new FormData();

            allowedFiles.forEach((file) => {
                formData.append(fieldName, file);
            });

            formData.append('uploadFolder', folder);
            formData.append('fieldName', fieldName);
            formData.append('isAutoUpload', 'true');

            submit(formData, {
                method: 'post',
                encType: "multipart/form-data",
            });
        } else {
            // ==================== MANUAL MODE ====================
            setPendingFiles(tempFiles);
        }
    }, [autoUpload, fieldName, folder, multiple, maxFiles, maxSize, submit]);

    /**
     * Manual Submit Function (শুধু autoUpload = false এর জন্য)
     * @param {Object} extraData - অন্যান্য ফর্ম ডাটা (title, description, etc)
     */
    const submitFiles = useCallback((extraData = {}) => {
        if (pendingFiles.length === 0) {
            alert("No files selected to upload");
            return;
        }

        setIsUploading(true);
        setError(null);

        const formData = new FormData();

        // Extra form data যোগ করা
        Object.entries(extraData).forEach(([key, value]) => {
            if (value != null) formData.append(key, value);
        });

        // ফাইলগুলো যোগ
        pendingFiles.forEach((item) => {
            formData.append(fieldName, item.file);
        });

        formData.append('uploadFolder', folder);
        formData.append('fieldName', fieldName);

        submit(formData, {
            method: 'post',
            encType: "multipart/form-data",
        });
    }, [pendingFiles, fieldName, folder, submit]);

    // ==================== ACTION RESPONSE HANDLER ====================
    useEffect(() => {
        if (navigation.state === 'idle' && actionData) {
            setIsUploading(false);

            if (actionData.success && actionData[fieldName]) {
                const uploaded = Array.isArray(actionData[fieldName])
                    ? actionData[fieldName]
                    : [actionData[fieldName]];

                setFiles(uploaded);
                setPendingFiles([]);
                setUploadingFiles([]);

                if (onUploadComplete) {
                    onUploadComplete(uploaded);
                }
            } else if (actionData.error) {
                setError(actionData.error);
            }
        }
    }, [actionData, navigation.state, fieldName, onUploadComplete]);

    // ==================== HELPER FUNCTIONS ====================
    const removeFile = (url) => {
        setFiles((prev) => prev.filter((f) => f.url !== url));
    };

    const clearAll = () => {
        // Cleanup object URLs to prevent memory leak
        uploadingFiles.forEach((item) => {
            if (item.preview) URL.revokeObjectURL(item.preview);
        });
        setFiles([]);
        setPendingFiles([]);
        setUploadingFiles([]);
        setError(null);
    };

    return {
        // States
        files,           // Final uploaded files (use this as value)
        pendingFiles,    // Files waiting to be uploaded (manual mode)
        uploadingFiles,  // Files currently uploading (for preview)
        isUploading,
        error,

        // Functions
        handleFileSelect, // onChange of file input
        submitFiles,      // Manual submit button এ ব্যবহার করবেন
        removeFile,
        clearAll,
    };
};