/**
 * ==========================================================
 * pages/AdminResults.jsx
 * ----------------------------------------------------------
 * Lumenre Results Portal
 *
 * Administrator Result Management
 *
 * Responsibilities:
 * - View uploaded result slips
 * - Release locked results
 * - Lock released results
 * - Search/filter results
 *
 * ==========================================================
 */

import { useEffect,useState,useContext,useRef } from "react";

import {
  Document,
  Page,
  pdfjs
} from "react-pdf";

pdfjs.GlobalWorkerOptions.workerSrc =
  new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();

import API from "../api/axios";
import { AdminAuthContext } from "../context/AdminAuthContext";

import {
  getResultDownloadName,
  getCloudinaryDownloadUrl
} from "../utils/resultDownload";


const AdminResults = () => {

  const { adminToken } = useContext(AdminAuthContext);


  const [results,setResults] = useState([]);
  const [loading,setLoading] = useState(true);
  const [search,setSearch] = useState("");

  const [selectedPdf,setSelectedPdf] = useState("");
  const [selectedStudent,setSelectedStudent] = useState("");
  const [selectedResult,setSelectedResult] = useState(null);

  const pdfViewerRef = useRef(null);

  const [
    pdfViewerSize,
    setPdfViewerSize
  ] = useState({
    width: 0,
    height: 0
  });

  useEffect(() => {

    if (!selectedPdf) {
      return;
    }

    const viewer =
      pdfViewerRef.current;

    if (!viewer) {
      return;
    }

    const updateSize = () => {

      setPdfViewerSize({

        width:
          viewer.clientWidth,

        height:
          viewer.clientHeight

      });

    };

    updateSize();

    const observer =
      new ResizeObserver(updateSize);

    observer.observe(viewer);

    return () => {

      observer.disconnect();

    };

  }, [selectedPdf]);



  const loadResults = async()=>{

    try{

      const response = await API.get(

        "/result-slips/admin/all",

        {
          headers:{
            Authorization:`Bearer ${adminToken}`
          }
        }

      );


      setResults(response.data.data);


    }catch(error){

      console.error(
        "Loading results failed:",
        error
      );

    }finally{

      setLoading(false);

    }

  };



  useEffect(()=>{

    loadResults();

  },[]);





  const releaseResult = async(id)=>{

    try{

      await API.patch(
        `/result-slips/${id}/release`,
        {},
        {
          headers:{
            Authorization:`Bearer ${adminToken}`
          }
        }
      );

      loadResults();


    }catch(error){

      console.error(error);

    }

  };





  const lockResult = async(id)=>{

    try{

      await API.patch(
        `/result-slips/${id}/lock`,
        {},
        {
          headers:{
            Authorization:`Bearer ${adminToken}`
          }
        }
      );


      loadResults();


    }catch(error){

      console.error(error);

    }

  };





  const filteredResults = results.filter(item=>{

    const name =
      item.student?.fullName?.toLowerCase() || "";

    const id =
      item.student?.studentId?.toLowerCase() || "";

    const text =
      search.toLowerCase();


    return(
      name.includes(text) ||
      id.includes(text)
    );

  });





  if(loading){

    return (

      <div className="p-8">

        <h4 className="font-semibold">
          Loading results...
        </h4>

      </div>

    );

  }





  return (

    <div className="space-y-6">



      <div>

        <h2 className="text-3xl font-bold text-slate-800">
          Result Management
        </h2>


        <p className="text-slate-500">
          Release, lock and monitor student results.
        </p>

      </div>





      {/* Search */}

      <div className="rounded-xl bg-white p-5 shadow">

        <input

          type="text"

          placeholder="Search student name or ID..."

          value={search}

          onChange={(e)=>setSearch(e.target.value)}

          className="w-full rounded-lg border p-3"

        />

      </div>






      {/* Results Table */}


      <div className="overflow-hidden rounded-xl bg-white shadow">


        <div className="overflow-x-auto">


          <table className="w-full text-left">


            <thead className="bg-slate-100">


              <tr>

                <th className="px-4 py-3">
                  Student
                </th>

                <th className="px-4 py-3">
                  Student ID
                </th>

                <th className="px-4 py-3">
                  Academic Year
                </th>

                <th className="px-4 py-3">
                  Year
                </th>

                <th className="px-4 py-3">
                  Semester
                </th>

                <th className="px-4 py-3">
                  Preview
                </th>

                <th className="px-4 py-3">
                  Status
                </th>

                <th className="px-4 py-3">
                  Action
                </th>


              </tr>


            </thead>





            <tbody>


              {
                filteredResults.length === 0 ?


                (

                  <tr>

                    <td
                      colSpan="8"
                      className="py-6 text-center text-slate-500"
                    >

                      No results found.

                    </td>


                  </tr>


                )


                :


                filteredResults.map(result=>(


                  <tr
                    key={result._id}
                    className="border-t"
                  >


                    <td className="px-4 py-3">

                      {result.student?.fullName}

                    </td>


                    <td className="px-4 py-3">

                      {result.student?.studentId}

                    </td>


                    <td className="px-4 py-3">

                      {result.academicYear}

                    </td>


                    <td className="px-4 py-3">

                      {result.year}

                    </td>


                    <td className="px-4 py-3">

                      Semester {result.semester}

                    </td>





                    <td className="px-4 py-3">


                      <button

                        className="rounded bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700"

                        onClick={() => {

                          setSelectedPdf(result.pdfUrl);

                          setSelectedStudent(
                            result.student?.fullName
                          );

                          setSelectedResult(result);

                        }}

                      >

                        View PDF

                      </button>


                    </td>





                    <td className="px-4 py-3">


                      {
                        result.released ?


                        (

                          <span className="rounded-full bg-green-100 px-3 py-1 text-sm text-green-700">

                            Released

                          </span>

                        )


                        :


                        (

                          <span className="rounded-full bg-yellow-100 px-3 py-1 text-sm text-yellow-700">

                            Locked

                          </span>

                        )

                      }


                    </td>





                    <td className="px-4 py-3">


                      {
                        result.released ?


                        (

                          <button

                            className="rounded bg-yellow-500 px-3 py-1 text-sm text-white hover:bg-yellow-600"

                            onClick={()=>lockResult(result._id)}

                          >

                            Lock

                          </button>


                        )


                        :


                        (

                          <button

                            className="rounded bg-green-600 px-3 py-1 text-sm text-white hover:bg-green-700"

                            onClick={()=>releaseResult(result._id)}

                          >

                            Release

                          </button>


                        )

                      }


                    </td>



                  </tr>


                ))

              }


            </tbody>


          </table>


        </div>


      </div>





      {/* ======================================================
          PDF PREVIEW MODAL
      ====================================================== */}

      {
        selectedPdf && (

          <div className="
            fixed
            inset-0
            z-50
            flex
            items-center
            justify-center
            bg-black/60
            p-2
            sm:p-4
          ">


            <div className="
              flex
              h-[95vh]
              w-full
              max-w-5xl
              flex-col
              overflow-hidden
              rounded-2xl
              bg-white
              p-3
              shadow-2xl
              sm:h-[90vh]
              sm:p-4
            ">


              {/* ==================================================
                  Modal Header
              =================================================== */}

              <div className="
                mb-2
                flex
                shrink-0
                items-center
                justify-between
                border-b
                bg-slate-50
                px-3
                py-3
                sm:px-6
              ">


                <div>

                  <h3 className="
                    text-lg
                    font-bold
                    text-slate-800
                  ">

                    Result Preview

                  </h3>


                  <p className="
                    text-sm
                    text-slate-500
                  ">

                    {selectedStudent}

                  </p>


                </div>



                <button

                  onClick={()=>{

                    setSelectedPdf("");

                    setSelectedStudent("");

                    setSelectedResult(null);

                  }}

                  className="
                    rounded-lg
                    bg-red-600
                    px-3
                    py-2
                    text-sm
                    font-semibold
                    text-white
                    hover:bg-red-700
                  "

                >

                  Close

                </button>


              </div>



              {/* ==================================================
                  PDF Viewer
              =================================================== */}

              <div
                ref={pdfViewerRef}
                className="
                  min-h-0
                  flex-1
                  overflow-hidden
                  rounded-lg
                  border
                "
              >

                <div className="
                  flex
                  h-full
                  w-full
                  items-center
                  justify-center
                  overflow-hidden
                ">

                  {
                    pdfViewerSize.width > 0 &&
                    pdfViewerSize.height > 0 && (

                      <Document

                        file={selectedPdf}

                        loading={

                          <p className="
                            text-sm
                            text-slate-500
                          ">

                            Loading PDF...

                          </p>

                        }

                        error={

                          <p className="
                            px-4
                            text-center
                            text-sm
                            text-red-600
                          ">

                            Unable to display this PDF.

                          </p>

                        }

                      >

                        <Page

                          pageNumber={1}

                          width={Math.min(

                            pdfViewerSize.width - 16,

                            (
                              pdfViewerSize.height - 16
                            ) * (595 / 842)

                          )}

                          renderTextLayer={false}

                          renderAnnotationLayer={false}

                        />

                      </Document>

                    )
                  }

                </div>

              </div>


              {/* ==================================================
                  Download Button
              =================================================== */}

              <div className="
                flex
                shrink-0
                justify-center
                pt-3
              ">


                <a

                  href={getCloudinaryDownloadUrl(

                    selectedPdf,

                    getResultDownloadName({

                      studentName:
                        selectedResult?.student?.fullName,

                      academicYear:
                        selectedResult?.academicYear,

                      year:
                        selectedResult?.year,

                      semester:
                        selectedResult?.semester

                    })

                  )}

                  target="_blank"

                  rel="noopener noreferrer"

                  className="
                    rounded-lg
                    bg-green-600
                    px-5
                    py-2
                    text-sm
                    font-semibold
                    text-white
                    shadow
                    transition
                    hover:bg-green-700
                  "

                >

                  Download PDF

                </a>


              </div>


            </div>

          </div>

        )
      }


    </div>

  );

};


export default AdminResults;