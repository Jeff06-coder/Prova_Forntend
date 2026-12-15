import { useRef, useState } from "react"
import type { ChangeEvent, FormEvent } from "react"
import { meApi } from "../api/meApi"
import { useAction } from "../hooks/useAction"
import { useAxios } from "../hooks/useAxios"
import { useObjectUrl } from "../hooks/useObjectUrl"
import type { User } from "../types/user"
import { ActionStatus } from "./ActionStatus"
import { RequestState } from "./RequestState"

/** As mesmas do VerifyImageMiddleware */
const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "gif", "webp"]

const getExtension = (fileName: string): string => fileName.split(".").pop()?.toLowerCase() ?? ""

const hasAllowedExtension = (file: File): boolean => ALLOWED_EXTENSIONS.includes(getExtension(file.name))

type PictureViewProps = { user: User }

/** V4: foto atual (blob de GET /me/picture) e envio de uma nova (POST /me/picture) */
export const PictureView = ({ user }: PictureViewProps) => {
    const [picture, setPicture] = useState<string | null>(user.picture)
    const [version, setVersion] = useState(0)
    const [selected, setSelected] = useState<File | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const { run, isRunning, error, success, setError, reset } = useAction()

    // Sem foto (picture null), nem pede: a API responderia 404
    const current = useAxios<Blob>({
        key: picture === null ? null : `picture:${picture}:${version}`,
        request: (signal) => meApi.downloadPicture(signal)
    })

    const currentUrl = useObjectUrl(current.data)
    const previewUrl = useObjectUrl(selected)
    const hasPicture = picture !== null
    const isSubmitDisabled = isRunning || selected === null

    const clearSelection = () => {
        setSelected(null)

        if (fileInputRef.current) {
            fileInputRef.current.value = ""
        }
    }

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        reset()
        const file = event.target.files?.[0] ?? null

        if (file === null) {
            setSelected(null)
            return
        }

        if (!hasAllowedExtension(file)) {
            clearSelection()
            setError(`Formato não aceito. Use: ${ALLOWED_EXTENSIONS.join(", ")}.`)
            return
        }

        setSelected(file)
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        if (selected === null) {
            setError("Escolha uma imagem primeiro.")
            return
        }

        await run(async () => {
            const saved = await meApi.uploadPicture(selected)
            setPicture(saved.picture)
            setVersion((value) => value + 1)
            clearSelection()
        }, { fallbackError: "Erro ao enviar a foto", successMessage: "Foto atualizada." })
    }

    return (
        <div className="row g-4">
            <section className="col-md-5">
                <h3 className="h6">Foto atual</h3>
                {!hasPicture && <p className="text-muted">Você ainda não tem foto.</p>}
                {hasPicture && (
                    <RequestState isLoading={current.isLoading} error={current.error} onRetry={current.refetch}>
                        {currentUrl && <img src={currentUrl} alt="Foto atual" className="img-thumbnail" style={{ maxWidth: "240px" }} />}
                    </RequestState>
                )}
            </section>

            <section className="col-md-7">
                <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
                    <div>
                        <label className="form-label" htmlFor="picture-file">Nova foto</label>
                        <input
                            id="picture-file"
                            ref={fileInputRef}
                            type="file"
                            className="form-control"
                            accept={ALLOWED_EXTENSIONS.map((extension) => `.${extension}`).join(",")}
                            onChange={handleFileChange}
                        />
                    </div>

                    {previewUrl && <img src={previewUrl} alt="Pré-visualização" className="img-thumbnail" style={{ maxWidth: "240px" }} />}

                    <div>
                        <button type="submit" className="btn btn-primary" disabled={isSubmitDisabled}>Enviar foto</button>
                    </div>
                </form>

                <ActionStatus isRunning={isRunning} error={error} success={success} />
            </section>
        </div>
    )
}
