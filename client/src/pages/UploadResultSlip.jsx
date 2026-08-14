/**
 * ==========================================================
 * File: pages/UploadResultSlip.jsx
 * ----------------------------------------------------------
 * Allows an administrator to upload PDF result slips.
 *
 * Features:
 * - Select student
 * - Select academic year
 * - Select year of study
 * - Select semester
 * - Upload PDF result slip
 * - Display real-time upload progress
 * - Prevent duplicate submission while uploading
 * - Display upload success/error messages
 * ==========================================================
 */

import {
  useEffect,
  useState,
  useContext
} from "react";

import API from "../api/axios";

import {
  AdminAuthContext
} from "../context/AdminAuthContext";


const UploadResultSlip = () => {

  const { adminToken } =
    useContext(AdminAuthContext);


  // ========================================================
  // State
  // ========================================================

  const [students,setStudents] =
    useState([]);

  const [message,setMessage] =
    useState("");

  const [file,setFile] =
    useState(null);

  const [uploading,setUploading] =
    useState(false);

  const [uploadProgress,setUploadProgress] =
    useState(0);


  const [formData,setFormData] = useState({

    student:"",
    academicYear:"2026",
    year:"1",
    semester:"1"

  });


  // ========================================================
  // Fetch Students
  // ========================================================

  useEffect(()=>{

    const fetchStudents = async()=>{

      try{

        const response = await API.get(

          "/students/admin/all",

          {
            params:{
              limit: 1000,
            },
          
            headers:{
              Authorization:
              `Bearer ${adminToken}`
            }
          }

        );


        setStudents(
          response.data.data || []
        );


      }catch(error){

        console.error(
          "Loading students failed:",
          error
        );

      }

    };


    fetchStudents();

  },[adminToken]);


  // ========================================================
  // Handle Form Changes
  // ========================================================

  const handleChange = (e)=>{

    setFormData({

      ...formData,

      [e.target.name]:
      e.target.value

    });

  };


  // ========================================================
  // Handle File Selection
  // ========================================================

  const handleFileChange = (e)=>{

    const selectedFile =
      e.target.files?.[0];


    if(!selectedFile){

      setFile(null);

      return;

    }


    // Check file type

    if(
      selectedFile.type !==
      "application/pdf"
    ){

      setMessage(
        "Please select a PDF file."
      );

      setFile(null);

      return;

    }


    // Check file size
    // Maximum: 10 MB

    const maxSize =
      10 * 1024 * 1024;


    if(selectedFile.size > maxSize){

      setMessage(
        "PDF file must not exceed 10 MB."
      );

      setFile(null);

      return;

    }


    setMessage("");

    setFile(selectedFile);

  };


  // ========================================================
  // Upload Result Slip
  // ========================================================

  const handleSubmit = async(e)=>{

    e.preventDefault();


    // Prevent duplicate uploads

    if(uploading){

      return;

    }


    // Make sure a file exists

    if(!file){

      setMessage(
        "Please select a PDF result slip."
      );

      return;

    }


    const uploadData =
      new FormData();


    uploadData.append(
      "student",
      formData.student
    );


    uploadData.append(
      "academicYear",
      formData.academicYear
    );


    uploadData.append(
      "year",
      formData.year
    );


    uploadData.append(
      "semester",
      formData.semester
    );


    uploadData.append(
      "file",
      file
    );


    try{

      // Start uploading

      setUploading(true);

      setUploadProgress(0);

      setMessage("");


      const response =
        await API.post(

          "/result-slips/upload",

          uploadData,

          {

            headers:{
              Authorization:
              `Bearer ${adminToken}`
            },


            // ==================================================
            // Upload Progress
            // ==================================================

            onUploadProgress:(progressEvent)=>{

              if(!progressEvent.total){

                return;

              }


              const percentCompleted =
                Math.round(

                  (
                    progressEvent.loaded /
                    progressEvent.total
                  ) * 100

                );


              setUploadProgress(
                percentCompleted
              );

            }

          }

        );


      // Upload completed

      setUploadProgress(100);


      setMessage(
        response.data.message ||
        "Result slip uploaded successfully."
      );


      // Clear selected file

      setFile(null);


      // Reset file input

      const fileInput =
        document.getElementById(
          "resultSlipFile"
        );


      if(fileInput){

        fileInput.value = "";

      }


    }catch(error){

      console.error(
        "Result slip upload failed:",
        error
      );


      setUploadProgress(0);


      setMessage(

        error.response?.data?.message ||

        "Upload failed. Please try again."

      );


    }finally{

      setUploading(false);

    }

  };


  // ========================================================
  // Render
  // ========================================================

  return (

    <div className="
      max-w-3xl
      space-y-6
    ">


      {/* ==================================================
          Page Header
      =================================================== */}

      <div>

        <h2 className="
          text-3xl
          font-bold
          text-slate-800
        ">

          Upload Result Slip

        </h2>


        <p className="
          text-slate-500
        ">

          Upload individual student PDF result slips.

        </p>

      </div>



      {/* ==================================================
          Upload Form
      =================================================== */}

      <div className="
        rounded-xl
        bg-white
        p-6
        shadow
      ">


        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >


          {/* Student */}

          <div>

            <label className="
              mb-1
              block
              text-sm
              font-medium
            ">

              Student

            </label>


            <select

              className="
                w-full
                rounded-lg
                border
                p-3
              "

              name="student"

              value={formData.student}

              onChange={handleChange}

              required

              disabled={uploading}

            >

              <option value="">
                Select Student
              </option>


              {
                students.map(student=>(

                  <option
                    key={student._id}
                    value={student._id}
                  >

                    {student.fullName}
                    {" "}
                    ({student.studentId})

                  </option>

                ))
              }


            </select>

          </div>



          {/* Academic Year */}

          <div>

            <label className="
              mb-1
              block
              text-sm
              font-medium
            ">

              Academic Year

            </label>


            <input

              className="
                w-full
                rounded-lg
                border
                p-3
              "

              name="academicYear"

              value={formData.academicYear}

              onChange={handleChange}

              disabled={uploading}

            />

          </div>



          {/* Year */}

          <div>

            <label className="
              mb-1
              block
              text-sm
              font-medium
            ">

              Year

            </label>


            <select

              className="
                w-full
                rounded-lg
                border
                p-3
              "

              name="year"

              value={formData.year}

              onChange={handleChange}

              disabled={uploading}

            >

              <option value="1">
                Year 1
              </option>

              <option value="2">
                Year 2
              </option>

              <option value="3">
                Year 3
              </option>

            </select>

          </div>



          {/* Semester */}

          <div>

            <label className="
              mb-1
              block
              text-sm
              font-medium
            ">

              Semester

            </label>


            <select

              className="
                w-full
                rounded-lg
                border
                p-3
              "

              name="semester"

              value={formData.semester}

              onChange={handleChange}

              disabled={uploading}

            >

              <option value="1">
                Semester 1
              </option>

              <option value="2">
                Semester 2
              </option>

            </select>

          </div>



          {/* PDF File */}

          <div>

            <label className="
              mb-1
              block
              text-sm
              font-medium
            ">

              PDF Result Slip

            </label>


            <input

              id="resultSlipFile"

              type="file"

              accept=".pdf,application/pdf"

              className="
                w-full
                rounded-lg
                border
                p-3
              "

              onChange={handleFileChange}

              disabled={uploading}

              required

            />


            <p className="
              mt-1
              text-xs
              text-slate-500
            ">

              PDF only. Maximum file size: 10 MB.

            </p>


            {
              file && (

                <p className="
                  mt-2
                  text-sm
                  text-slate-600
                ">

                  Selected:
                  {" "}
                  <span className="font-medium">

                    {file.name}

                  </span>

                </p>

              )
            }

          </div>



          {/* ==================================================
              Upload Progress
          =================================================== */}

          {
            uploading && (

              <div className="
                rounded-lg
                bg-slate-50
                p-4
              ">


                <div className="
                  mb-2
                  flex
                  items-center
                  justify-between
                ">

                  <span className="
                    text-sm
                    font-medium
                    text-slate-700
                  ">

                    Uploading PDF...

                  </span>


                  <span className="
                    text-sm
                    font-semibold
                    text-blue-700
                  ">

                    {uploadProgress}%

                  </span>

                </div>


                <div className="
                  h-3
                  w-full
                  overflow-hidden
                  rounded-full
                  bg-slate-200
                ">

                  <div

                    className="
                      h-full
                      rounded-full
                      bg-blue-600
                      transition-all
                      duration-300
                    "

                    style={{
                      width:
                      `${uploadProgress}%`
                    }}

                  />

                </div>


                <p className="
                  mt-2
                  text-xs
                  text-slate-500
                ">

                  Please do not close or refresh this page.

                </p>

              </div>

            )
          }



          {/* ==================================================
              Submit Button
          =================================================== */}

          <button

            type="submit"

            disabled={uploading}

            className={`
              w-full
              rounded-lg
              py-3
              font-semibold
              text-white
              transition
              ${
                uploading
                ? "cursor-not-allowed bg-slate-400"
                : "bg-blue-600 hover:bg-blue-700"
              }
            `}

          >

            {
              uploading
              ? `Uploading... ${uploadProgress}%`
              : "Upload Result Slip"
            }

          </button>


        </form>

      </div>



      {/* ==================================================
          Message
      =================================================== */}

      {
        message && (

          <div className="
            rounded-lg
            bg-blue-100
            p-4
            text-blue-700
          ">

            {message}

          </div>

        )
      }


    </div>

  );

};


export default UploadResultSlip;