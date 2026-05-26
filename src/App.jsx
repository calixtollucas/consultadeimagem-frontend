import { useState } from 'react'

import { api }
  from './services/api'

import { supabase }
  from './services/supabase'

function App() {

  const BUCKET_NAME =
    'consulta_imagem'

  const [image, setImage] =
    useState(null)

  const [shoulderWidth, setShoulderWidth] =
    useState('')

  const [chest, setChest] =
    useState('')

  const [waistSize, setWaistSize] =
    useState('')

  const [hipSize, setHipSize] =
    useState('')

  const [loading, setLoading] =
    useState(false)

  const [job, setJob] =
    useState(null)

  async function handleSubmit(e) {

    e.preventDefault()

    // =========================
    // valida imagem
    // =========================

    if (!image) {

      alert('Selecione uma imagem PNG.')

      return
    }

    // =========================
    // parse medidas
    // =========================

    const parsedShoulder =
      parseFloat(shoulderWidth)

    const parsedChest =
      parseFloat(chest)

    const parsedWaist =
      parseFloat(waistSize)

    const parsedHip =
      parseFloat(hipSize)

    // =========================
    // valida medidas
    // =========================

    if (

      parsedShoulder <= 0 ||

      parsedChest <= 0 ||

      parsedWaist <= 0 ||

      parsedHip <= 0

    ) {

      alert(
        'Todas as medidas devem ser maiores que 0.'
      )

      return
    }

    setLoading(true)

    setJob(null)

    try {

      // =========================
      // upload imagem
      // =========================

      const fileName =
        `${Date.now()}-${image.name}`

      const uploadResponse =
        await supabase
          .storage
          .from(BUCKET_NAME)
          .upload(fileName, image)

      if (uploadResponse.error) {

        throw uploadResponse.error
      }

      // =========================
      // url pública
      // =========================

      const publicUrlResponse =
        supabase
          .storage
          .from(BUCKET_NAME)
          .getPublicUrl(fileName)

      const imageUrl =
        publicUrlResponse
          .data
          .publicUrl

      // aguarda propagação CDN
      await new Promise(
        resolve =>
          setTimeout(resolve, 10000)
      )

      // =========================
      // cria job
      // =========================

      const analyzeResponse =
        await api.post('/analyze', {

          shoulderWidth:
            parsedShoulder,

          waistSize:
            parsedWaist,

          hipSize:
            parsedHip,

          chest:
            parsedChest,

          imageUrl

        })

      const createdJob =
        analyzeResponse.data

      setJob(createdJob)

      const jobId =
        createdJob.uuid

      // =========================
      // polling
      // =========================

      const interval =
        setInterval(async () => {

          try {

            const response =
              await api.get(
                `/job/${jobId}`
              )

            const updatedJob =
              response.data

            setJob(updatedJob)

            if (
              updatedJob.status ===
              'DONE'
            ) {

              clearInterval(interval)

              setLoading(false)
            }

            if (
              updatedJob.status ===
              'FAILED'
            ) {

              clearInterval(interval)

              setLoading(false)

              alert(
                'Erro ao processar análise.'
              )
            }

          } catch (err) {

            console.error(err)

            clearInterval(interval)

            setLoading(false)

            alert(
              'Erro ao consultar status.'
            )
          }

        }, 3000)

    } catch (err) {

      console.error(err)

      alert('Erro ao enviar análise.')

      setLoading(false)
    }
  }

  return (

    <div className="container py-5">

      <div className="row justify-content-center">

        <div className="col-lg-7">

          <div className="card shadow">

            <div className="card-body p-4">

              <h2 className="text-center mb-4">

                Consultoria de Imagem

              </h2>

              <form onSubmit={handleSubmit}>

                {/* FOTO */}

                <div className="mb-3">

                  <label className="form-label">

                    Foto PNG

                  </label>

                  <input
                    type="file"
                    className="form-control"
                    accept=".png,image/png"

                    onChange={(e) => {

                      const file =
                        e.target.files[0]

                      if (!file) return

                      if (
                        file.type !==
                        'image/png'
                      ) {

                        alert(
                          'Apenas imagens PNG são permitidas.'
                        )

                        e.target.value = ''

                        return
                      }

                      setImage(file)
                    }}
                  />

                </div>

                {/* OMBROS */}

                <div className="mb-3">

                  <label className="form-label">

                    Ombros (cm)

                  </label>

                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="form-control"
                    value={shoulderWidth}

                    onChange={(e) =>
                      setShoulderWidth(
                        e.target.value
                      )
                    }
                  />

                </div>

                {/* PEITO */}

                <div className="mb-3">

                  <label className="form-label">

                    Peito (cm)

                  </label>

                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="form-control"
                    value={chest}

                    onChange={(e) =>
                      setChest(
                        e.target.value
                      )
                    }
                  />

                </div>

                {/* CINTURA */}

                <div className="mb-3">

                  <label className="form-label">

                    Cintura (cm)

                  </label>

                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="form-control"
                    value={waistSize}

                    onChange={(e) =>
                      setWaistSize(
                        e.target.value
                      )
                    }
                  />

                </div>

                {/* QUADRIL */}

                <div className="mb-4">

                  <label className="form-label">

                    Quadril (cm)

                  </label>

                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="form-control"
                    value={hipSize}

                    onChange={(e) =>
                      setHipSize(
                        e.target.value
                      )
                    }
                  />

                </div>

                {/* BOTÃO */}

                <button
                  type="submit"
                  className="btn btn-dark w-100"
                  disabled={loading}
                >

                  {
                    loading
                      ? 'Processando...'
                      : 'Enviar análise'
                  }

                </button>

              </form>

            </div>

          </div>

          {/* STATUS */}

          {
            job && (

              <div className="card shadow mt-4">

                <div className="card-body">

                  <h4 className="mb-3">

                    Status da análise

                  </h4>

                  <p>

                    <strong>UUID:</strong>
                    {' '}
                    {job.uuid}

                  </p>

                  <p>

                    <strong>Status:</strong>
                    {' '}
                    {job.status}

                  </p>

                </div>

              </div>

            )
          }

          {/* RESULTADO */}

          {
            job?.result && (

              <div className="card shadow mt-4">

                <div className="card-body">

                  <h3 className="mb-4">

                    Resultado

                  </h3>

                  <p>

                    <strong>Biotipo:</strong>
                    {' '}
                    {job.result.biotype}

                  </p>

                  <p>

                    <strong>Descrição:</strong>
                    {' '}
                    {
                      job.result
                        .biotypeDescription
                    }

                  </p>

                  <p>

                    <strong>Formato do rosto:</strong>
                    {' '}
                    {job.result.faceShape}

                  </p>

                  <p>

                    <strong>Penteado:</strong>
                    {' '}
                    {
                      job.result
                        .hairStyleSuggestion
                    }

                  </p>

                  <p>

                    <strong>Acessórios:</strong>
                    {' '}
                    {
                      job.result
                        .accessoriesSuggestion
                    }

                  </p>

                  <p>

                    <strong>Estilo:</strong>
                    {' '}
                    {
                      job.result
                        .styleSuggestion
                    }

                  </p>

                  <p>

                    <strong>Temperatura da pele:</strong>
                    {' '}
                    {
                      job.result
                        .skinTemperature
                    }

                  </p>

                  {/* CORES */}

                  <div className="mb-4">

                    <strong>
                      Cores sugeridas:
                    </strong>

                    <div className="d-flex flex-wrap gap-2 mt-2">

                      {
                        job.result
                          .suggestedColors
                          ?.map((color) => (

                            <div
                              key={color}

                              style={{

                                width: 50,

                                height: 50,

                                borderRadius: 8,

                                backgroundColor:
                                  `#${color}`,

                                border:
                                  '1px solid #ccc'

                              }}
                            />

                          ))
                      }

                    </div>

                  </div>

                  {/* PROMPT */}

                  <div className="mt-4">

                    <strong>
                      Prompt da Imagem:
                    </strong>

                    <div
                      className="mt-2 p-3 bg-light border rounded"
                      style={{
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        overflowWrap: 'break-word'
                      }}
                    >

                      {job.result?.imagePrompt || 'Sem prompt gerado.'}

                    </div>

                  </div>

                </div>

              </div>

            )
          }

        </div>

      </div>

    </div>
  )
}

export default App