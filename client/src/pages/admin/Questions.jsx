import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import { toast } from "sonner";

import DashboardLayout from "../../layouts/DashboardLayout";

import QuestionHeader from "../../components/questions/QuestionHeader";
import QuestionFilters from "../../components/questions/QuestionFilters";
import QuestionTable from "../../components/questions/QuestionTable";
import QuestionPagination from "../../components/questions/QuestionPagination";
import DeleteQuestionModal from "../../components/questions/DeleteQuestionModal";
import ImportQuestionsModal from "../../components/questions/ImportQuestionsModal";

import {
  fetchQuestions,
  fetchQuestionMetadata,
  deleteQuestion,
} from "../../redux/adminQuestion/questionThunk";

import {
  setFilters,
  resetFilters,
  setPage,
} from "../../redux/adminQuestion/questionSlice";

import {
  selectQuestions,
  selectQuestionLoading,
  selectQuestionError,
  selectQuestionPagination,
  selectQuestionFilters,
  selectQuestionSubjects,
  selectQuestionChaptersBySubject,
} from "../../redux/adminQuestion/questionSelectors";

function Questions() {
  const dispatch = useDispatch();

  const navigate = useNavigate();


  // ===========================
  // Redux State
  // ===========================

  const questions = useSelector(
    selectQuestions
  );

  const loading = useSelector(
    selectQuestionLoading
  );

  const error = useSelector(
    selectQuestionError
  );

  const pagination = useSelector(
    selectQuestionPagination
  );

  const filters = useSelector(
    selectQuestionFilters
  );
    const subjects = useSelector(
    selectQuestionSubjects
  );

  const chaptersBySubject = useSelector(
    selectQuestionChaptersBySubject
  );

  // ===========================
  // Local State
  // ===========================

  const [selectedQuestion, setSelectedQuestion] =
    useState(null);

  const [isDeleteModalOpen, setDeleteModalOpen] =
    useState(false);

  const [isImportModalOpen, setImportModalOpen] =
    useState(false);

  // ===========================
  // Fetch Questions
  // ===========================

  useEffect(() => {
    dispatch(
fetchQuestions({
        page: pagination.page,
        limit: pagination.limit,
        search: filters.search,
        subject: filters.subject,
        chapter: filters.chapter,
        difficulty: filters.difficulty,
        sortBy: filters.sortBy,
        order: filters.order,
      })
    );
  }, [
    dispatch,
    pagination.page,
    pagination.limit,
    filters.search,
    filters.subject,
    filters.chapter,
    filters.difficulty,
    filters.sortBy,
    filters.order,
  ]);

  useEffect(() => {
    dispatch(fetchQuestionMetadata());
  }, [dispatch]);
    // ==========================================
  // Add Question
  // ==========================================

const handleAddQuestion = () => {
  navigate("/admin/questions/create");
};

  // ==========================================
  // Preview Question
  // ==========================================

  const handlePreview = (question) => {
    navigate(`/admin/questions/${question._id}`);
  };

  // ==========================================
  // Edit Question
  // ==========================================

  const handleEdit = (question) => {
    navigate(`/admin/questions/edit/${question._id}`);
  };

  // ==========================================
  // Open Delete Modal
  // ==========================================

  const handleDeleteClick = (question) => {
    setSelectedQuestion(question);
    setDeleteModalOpen(true);
  };

  // ==========================================
  // Close Delete Modal
  // ==========================================

  const handleCloseDeleteModal = () => {
    setDeleteModalOpen(false);
    setSelectedQuestion(null);
  };

  // ==========================================
  // Confirm Delete
  // ==========================================

  const handleDeleteConfirm = async () => {
    if (!selectedQuestion) return;

    try {
      await dispatch(
        deleteQuestion(selectedQuestion._id)
      ).unwrap();

      toast.success(
        "Question deleted successfully."
      );

      handleCloseDeleteModal();

      dispatch(
        fetchQuestions({
          page: pagination.page,
          limit: pagination.limit,
          search: filters.search,
          subject: filters.subject,
          chapter: filters.chapter,
          difficulty: filters.difficulty,
          sortBy: filters.sortBy,
          order: filters.order,
        })
      );

    } catch (error) {
      toast.error(
        error || "Failed to delete question."
      );
    }
  };

    // ==========================
    // Search / Filter
    // ==========================

    const handleFilterChange = (data) => {
      dispatch(setFilters(data));
    };

    // ==========================
    // Reset
    // ==========================

    const handleResetFilters = () => {
      dispatch(resetFilters());
    };

    // ==========================
    // Pagination
    // ==========================

    const handlePageChange = (page) => {
      dispatch(setPage(page));
    };
    return (
      <DashboardLayout>

      <div className="space-y-8">

        {/* ==========================
            Header
        ========================== */}

        <QuestionHeader
          totalQuestions={pagination.total}
          onAddQuestion={handleAddQuestion}
          onImportQuestions={() => setImportModalOpen(true)}
        />

        {/* ==========================
            Filters
        ========================== */}

        <QuestionFilters
          filters={filters}
          subjects={subjects}
          chapters={
            filters.subject
              ? chaptersBySubject[
                  filters.subject
                ] || []
              : Object.values(
                  chaptersBySubject
                )
                  .flat()
                  .filter(
                    (chapter, index, array) =>
                      array.indexOf(chapter) === index
                  )
          }
          onChange={handleFilterChange}
          onReset={handleResetFilters}
        />

        {/* ==========================
            Questions Table
        ========================== */}

        <QuestionTable
          questions={questions}
          loading={loading}
          error={error}
          onPreview={handlePreview}
          onEdit={handleEdit}
          onDelete={handleDeleteClick}
        />

        {/* ==========================
            Pagination
        ========================== */}

        <QuestionPagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.total}
          pageSize={pagination.limit}
          onPageChange={handlePageChange}
        />

        {/* ==========================
            Delete Modal
        ========================== */}

        <DeleteQuestionModal
          isOpen={isDeleteModalOpen}
          question={selectedQuestion}
          loading={loading}
          onClose={handleCloseDeleteModal}
          onConfirm={handleDeleteConfirm}
        />

        <ImportQuestionsModal
          isOpen={isImportModalOpen}
          onClose={() => setImportModalOpen(false)}
          onSuccess={() => {
            dispatch(
              fetchQuestions({
                page: 1,
                limit: pagination.limit,
                search: filters.search,
                subject: filters.subject,
                chapter: filters.chapter,
                difficulty: filters.difficulty,
                sortBy: filters.sortBy,
                order: filters.order,
              })
            );
            dispatch(fetchQuestionMetadata());
          }}
        />

      </div>

    </DashboardLayout>
  );
};


export default Questions;
